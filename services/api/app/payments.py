from __future__ import annotations

import hashlib
import hmac
import json
import logging
import re
import threading
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException

from . import service

log = logging.getLogger('hostelxpress.payments')

_QR_ID_RE = re.compile(r'qr_[A-Za-z0-9_-]{1,125}')
_PAY_ID_RE = re.compile(r'pay_[A-Za-z0-9_-]{1,124}')
_RFND_ID_RE = re.compile(r'rfnd_[A-Za-z0-9_-]{1,123}')


class RazorpayProvider:
    """Official HTTPS QR/Payment/Refund APIs. Secrets remain exclusively on the server."""
    def __init__(self, settings):
        self.settings = settings
        self._client: httpx.Client | None = None
        self._client_lock = threading.Lock()

    def _get_client(self) -> httpx.Client:
        with self._client_lock:
            if self._client is None:
                self._client = httpx.Client(
                    base_url='https://api.razorpay.com/v1',
                    auth=(self.settings.razorpay_key_id, self.settings.razorpay_key_secret),
                    timeout=10,
                    follow_redirects=False,
                )
            return self._client

    def close(self) -> None:
        with self._client_lock:
            client, self._client = self._client, None
        if client is not None:
            client.close()

    def request(self, method, path, **kwargs):
        if not self.settings.razorpay_key_id or not self.settings.razorpay_key_secret:
            raise HTTPException(503,'Razorpay is not configured')
        try:
            response = self._get_client().request(method,path,**kwargs)
            response.raise_for_status()
            return response.json()
        except (httpx.HTTPError,ValueError):
            raise HTTPException(502,'The payment provider could not confirm this request; retry safely') from None

    def create_qr(self, order_id, request_id, expires_at):
        return self.request('POST','/payments/qr_codes',json={
            'type':'upi_qr','name':'Hostelxpress delivery','usage':'single_use','fixed_amount':True,
            'payment_amount':1000,'close_by':int(expires_at.timestamp()),
            'notes':{'hostelxpress_order_id':str(order_id),'request_id':str(request_id)}})

    def payment_and_qrs(self,payment_id,qr_id=None):
        payment = self.request('GET','/payments/'+payment_id)
        if qr_id is not None:
            return payment,[{'id':qr_id}]
        # Generic payment events may omit a QR ID. These results only discover
        # candidates. The QR-specific endpoint must confirm the relationship.
        qrs = self.request('GET','/payments/qr_codes',params={'payment_id':payment_id})
        return payment,qrs.get('items',[])

    def payment_matches_qr(self,payment_id,qr_id):
        if not _QR_ID_RE.fullmatch(qr_id):
            return False
        result = self.request('GET','/payments/qr_codes/'+qr_id+'/payments',params={'count':100})
        items = result.get('items',[]) if isinstance(result,dict) else []
        return isinstance(items,list) and any(isinstance(item,dict) and item.get('id')==payment_id for item in items)

    def get_refund(self,refund_id):
        if not _RFND_ID_RE.fullmatch(refund_id):
            raise HTTPException(400,'Missing provider refund identity')
        return self.request('GET','/refunds/'+refund_id)


def safe_qr_image_url(url):
    if not isinstance(url,str) or not url.startswith('https://'):
        return False
    if '\\' in url or any(char.isspace() or ord(char)<32 or ord(char)==127 for char in url):
        return False
    try:
        parsed=urlsplit(url)
        port=parsed.port
    except ValueError:
        return False
    if parsed.scheme!='https' or parsed.username or parsed.password or parsed.fragment or '@' in parsed.netloc:
        return False
    if port not in (None,443):
        return False
    host=(parsed.hostname or '').lower().rstrip('.')
    return host=='rzp.io' or host=='razorpay.com' or host.endswith('.razorpay.com')


def _unexpired(value) -> bool:
    if isinstance(value,str):
        try:
            value=datetime.fromisoformat(value.replace('Z','+00:00'))
        except ValueError:
            return False
    if not isinstance(value,datetime):
        return False
    if value.tzinfo is None:
        return False
    return value>service.now()


def response(payment):
    is_demo = payment['is_demo']
    state = ('refunded' if payment['status']=='Refunded' else
             'paid' if payment['status']=='Captured' else
             'failed' if payment['status']=='Failed' else
             'reconciling' if payment['status']=='Authorized' or payment['provider_state']!='ready' else 'pending')
    if state=='pending' and not is_demo and not safe_qr_image_url(payment.get('qr_image_url')):
        # If provider creation succeeded but the app cannot display a usable
        # QR, never imply that an unpayable icon is a live payment QR.
        state='reconciling'
    # Fail closed in real mode: missing or unparseable expiry hides the QR image.
    show_qr = state=='pending' and not is_demo and _unexpired(payment.get('expires_at'))
    return {'order_id':payment['order_id'],'qr_id':payment['razorpay_qr_id'],
            'amount':payment['amount'],'currency':payment['currency'],
            'provider':'demo' if is_demo else 'razorpay',
            'status':state,
            'qr_image_url':payment['qr_image_url'] if show_qr else None,
            'qr_payload':('HOSTELXPRESS_DEMO_NONPAYABLE:'+str(payment['request_id'])) if is_demo else None,
            'expires_at':payment['expires_at'],'is_demo':is_demo}


def get_payment(conn, order_id, user_id):
    """Read-only, owner-scoped payment lookup. No provider call and no QR creation."""
    owned = conn.execute('SELECT status FROM public.orders WHERE id=%s AND user_id=%s',
                         (order_id,user_id)).fetchone()
    if not owned:
        raise HTTPException(404,'Order not found')
    payment = conn.execute(
        'SELECT * FROM public.transactions WHERE order_id=%s '
        'ORDER BY created_at DESC,id DESC LIMIT 1',(order_id,),
    ).fetchone()
    if not payment:
        raise HTTPException(404,'No payment request for this delivery')
    view=response(payment)
    # A QR attached to an order that is no longer awaiting arrival payment
    # must never be displayed as payable (even if provider TTL remains valid).
    # A captured/refunded financial fact remains visible for reconciliation.
    if owned['status']!='Arrived' and view['status']=='pending':
        view['status']='reconciling'
        view['qr_image_url']=None
    return view


def create_payment(db, provider, order_id, user_id, is_demo):
    with db.connection() as conn:
        order,bot = service.lock_order(conn,order_id,user_id)
        if order['status'] not in {'Arrived','Paid'} or not bot:
            raise HTTPException(409,'Payment is available after your delivery arrives')
        existing = conn.execute("SELECT * FROM public.transactions WHERE order_id=%s AND status IN ('Pending','Authorized','Captured','Refunded') ORDER BY created_at DESC LIMIT 1 FOR UPDATE",(order_id,)).fetchone()
        if existing:
            if existing['provider_state']=='creating':
                raise HTTPException(409,'Payment creation is pending reconciliation; no second QR was created')
            if existing['expires_at'] and existing['expires_at']<=service.now() and existing['status']=='Pending':
                raise HTTPException(409,'This QR expired; payment must be reconciled before another QR is issued')
            view=response(existing)
            if order['status']!='Arrived' and view['status']=='pending':
                # A Paid order with an uncaptured payment is inconsistent.
                # Surface a hold rather than a QR that could cause a duplicate.
                view['status']='reconciling'
                view['qr_image_url']=None
            return view
        expires_at = service.now()+timedelta(minutes=16)
        payment = conn.execute("INSERT INTO public.transactions(order_id,provider_state,is_demo,expires_at) VALUES(%s,'creating',%s,%s) RETURNING *",(order_id,is_demo,expires_at)).fetchone()
        request_id = payment['request_id']
    # The creating intent is durable before making an external network call.
    if is_demo:
        qr = {'id':'demo_qr_'+str(request_id),'image_url':None,'payment_amount':1000,
              'fixed_amount':True,'usage':'single_use','type':'upi_qr'}
    else:
        try:
            qr = provider.create_qr(order_id,request_id,expires_at)
        except HTTPException:
            # An HTTP timeout can still mean a provider QR exists: retain creating
            # state and require reconciliation rather than creating a duplicate.
            raise
    if not (isinstance(qr,dict) and isinstance(qr.get('id'),str) and qr['id']
            and qr.get('payment_amount')==1000 and qr.get('fixed_amount') is True
            and qr.get('usage')=='single_use' and qr.get('type')=='upi_qr'):
        raise HTTPException(502,'Provider QR does not match this fixed-price payment intent')
    if not is_demo:
        # Treat a malformed provider response like an ambiguous creation: the
        # durable intent stays 'creating' until an operator reconciles it.
        if not _QR_ID_RE.fullmatch(qr['id']) or qr.get('status')!='active':
            raise HTTPException(502,'Provider did not confirm an active fixed-price QR')
        provider_close_by=qr.get('close_by')
        if isinstance(provider_close_by,bool) or not isinstance(provider_close_by,int):
            raise HTTPException(502,'Provider did not return a valid QR expiry')
        try:
            actual_expiry=datetime.fromtimestamp(provider_close_by,tz=timezone.utc)
        except (OverflowError,OSError,ValueError):
            raise HTTPException(502,'Provider QR expiry was invalid') from None
        if actual_expiry<=service.now() or actual_expiry>expires_at+timedelta(seconds=60):
            raise HTTPException(502,'Provider QR expiry does not match the payment intent')
        expires_at=actual_expiry
        url=qr.get('image_url')
        if not safe_qr_image_url(url):
            raise HTTPException(502,'Provider did not supply a usable HTTPS QR image')
    with db.connection() as conn:
        order,_ = service.lock_order(conn,order_id,user_id)
        payment = conn.execute("UPDATE public.transactions SET razorpay_qr_id=%s,qr_image_url=%s,expires_at=%s,provider_state='ready' WHERE request_id=%s AND provider_state='creating' RETURNING *",(qr['id'],qr.get('image_url'),expires_at,request_id)).fetchone()
        if not payment:
            raise HTTPException(409,'Payment intent changed; refresh your order')
        # Provider creation outlives the first transaction. Save its identity
        # even when the order changed, but withhold an ineligible payable QR.
        view=response(payment)
        if order['status']!='Arrived' and view['status']=='pending':
            view['status']='reconciling'
            view['qr_image_url']=None
        return view


def verify_signature(raw:bytes,signature:str | None,secret:str):
    if not secret:
        raise HTTPException(503,'Payment webhook is not configured')
    expected = hmac.new(secret.encode(),raw,hashlib.sha256).hexdigest()
    if signature is None or len(signature)!=64 or not hmac.compare_digest(expected,signature):
        raise HTTPException(401,'Invalid payment webhook signature')


def process_webhook(db,provider,raw,event_id):
    if not event_id or len(event_id)>255 or not event_id.isprintable():
        raise HTTPException(400,'A valid Razorpay event ID is required')
    try:
        body=json.loads(raw)
        event_type=body['event']
        if not isinstance(event_type,str):
            raise ValueError()
    except (ValueError,KeyError,TypeError):
        raise HTTPException(400,'Malformed payment webhook') from None
    digest=hashlib.sha256(raw).hexdigest()
    advisory=int.from_bytes(hashlib.sha256(('razorpay:'+event_id).encode()).digest()[:8],'big',signed=True)
    with db.connection() as conn:
        conn.execute('SELECT pg_advisory_xact_lock(%s)',(advisory,))
        prior=conn.execute("SELECT * FROM hostelxpress_private.webhook_inbox WHERE provider='razorpay' AND event_id=%s",(event_id,)).fetchone()
        if prior:
            if prior['payload_sha256']!=digest:
                raise HTTPException(409,'Webhook event ID was reused with a different body')
            return {'received':True,'duplicate':True,'outcome':prior['outcome']}
        outcome='ignored'
        payment_id=None
        if event_type=='refund.processed':
            payload=body.get('payload')
            refund_wrapper=payload.get('refund') if isinstance(payload,dict) else None
            entity=refund_wrapper.get('entity') if isinstance(refund_wrapper,dict) else None
            if not isinstance(entity,dict):
                raise HTTPException(400,'Malformed provider refund resource')
            refund_id=entity.get('id')
            payment_id=entity.get('payment_id')
            if not isinstance(refund_id,str) or not _RFND_ID_RE.fullmatch(refund_id):
                raise HTTPException(400,'Missing provider refund identity')
            if not isinstance(payment_id,str) or not _PAY_ID_RE.fullmatch(payment_id):
                raise HTTPException(400,'Missing provider payment identity')
            refund=provider.get_refund(refund_id)
            refund_amount=refund.get('amount') if isinstance(refund,dict) else None
            if not (isinstance(refund,dict) and refund.get('id')==refund_id
                    and refund.get('payment_id')==payment_id and refund.get('status')=='processed'
                    and refund.get('currency')=='INR'
                    and isinstance(refund_amount,int) and not isinstance(refund_amount,bool)
                    and 0 < refund_amount <= 1000):
                raise HTTPException(400,'Provider refund state, amount, or currency does not match this event')
            candidate=conn.execute('SELECT * FROM public.transactions WHERE razorpay_payment_id=%s AND is_demo=false',(payment_id,)).fetchone()
            if not candidate:
                raise HTTPException(400,'Refund does not match a known captured transaction')
            order,_=service.lock_order(conn,candidate['order_id'])
            candidate=conn.execute('SELECT * FROM public.transactions WHERE id=%s FOR UPDATE',(candidate['id'],)).fetchone()
            if order['is_demo']:
                raise HTTPException(400,'Refund and application order do not match')
            if candidate['status']=='Refunded':
                outcome='already_refunded'
            elif candidate['status']!='Captured':
                raise HTTPException(400,'Refund target transaction is not captured')
            else:
                conn.execute("UPDATE public.transactions SET status='Refunded' WHERE id=%s",(candidate['id'],))
                conn.execute(
                    "UPDATE hostelxpress_private.command_outbox SET status='rejected',last_error='payment_refunded' "
                    "WHERE order_id=%s AND command='unlock_inner' AND status='pending'",
                    (order['id'],),
                )
                service.event(conn,order['id'],order['status'],'Razorpay refund processed; pickup unlock disabled')
                log.warning('Refund processed order_id=%s payment_id=%s refund_id=%s amount=%s',
                            order['id'],payment_id,refund_id,refund_amount)
                outcome='refund_processed_unlock_blocked'
        elif event_type in {'payment.captured','qr_code.credited','payment.failed'}:
            payload=body.get('payload')
            payment_wrapper=payload.get('payment') if isinstance(payload,dict) else None
            entity=payment_wrapper.get('entity') if isinstance(payment_wrapper,dict) else None
            if not isinstance(entity,dict):
                raise HTTPException(400,'Malformed provider payment resource')
            payment_id=entity.get('id')
            if not isinstance(payment_id,str) or not _PAY_ID_RE.fullmatch(payment_id):
                raise HTTPException(400,'Missing provider payment identity')
            qr_wrapper=payload.get('qr_code')
            qr_entity=qr_wrapper.get('entity') if isinstance(qr_wrapper,dict) else None
            qr_id=qr_entity.get('id') if isinstance(qr_entity,dict) else None
            if event_type=='qr_code.credited' and (
                not isinstance(qr_id,str) or not _QR_ID_RE.fullmatch(qr_id)
            ):
                raise HTTPException(400,'Missing provider QR identity')
            payment,qrs=provider.payment_and_qrs(payment_id,qr_id if event_type=='qr_code.credited' else None)
            expected_status='failed' if event_type=='payment.failed' else 'captured'
            valid_state=isinstance(payment,dict) and (payment.get('status')==expected_status or (expected_status=='failed' and payment.get('status')=='captured' and payment.get('captured') is True))
            if not (valid_state and payment.get('id')==payment_id
                    and (expected_status=='failed' or payment.get('captured') is True) and payment.get('amount')==1000
                    and payment.get('currency')=='INR'):
                raise HTTPException(400,'Provider payment state, amount, or currency does not match this event')
            qr_ids=[qr['id'] for qr in qrs if isinstance(qr,dict) and isinstance(qr.get('id'),str)]
            candidates=conn.execute('SELECT * FROM public.transactions WHERE razorpay_qr_id=ANY(%s) AND is_demo=false',(qr_ids,)).fetchall() if qr_ids else []
            candidate=candidates[0] if len(candidates)==1 else None
            if not candidate or not provider.payment_matches_qr(payment_id,candidate['razorpay_qr_id']):
                raise HTTPException(400,'Payment does not belong to a saved application QR')
            order,_=service.lock_order(conn,candidate['order_id'])
            candidate=conn.execute('SELECT * FROM public.transactions WHERE id=%s FOR UPDATE',(candidate['id'],)).fetchone()
            if order['is_demo'] or candidate['amount']!=1000 or candidate['currency']!='INR':
                raise HTTPException(400,'Payment and application order do not match')
            if expected_status=='failed':
                if (payment.get('status')=='captured' or candidate['status'] in {'Captured','Refunded'}
                        or order['status'] in service.TERMINAL or order['status']!='Arrived'):
                    outcome='ignored_stale_failure'
                else:
                    # Routine UPI errors (wrong PIN, bank timeout) leave Razorpay's
                    # single_use QR active until expiry. Keep the order Arrived and
                    # the rover healthy so the student can retry safely without
                    # bricking the other two compartments.
                    service.event(conn,order['id'],'Arrived','UPI payment attempt failed; QR remains active for retry until expiry')
                    log.warning('Retryable payment attempt failed order_id=%s payment_id=%s event_id=%s',
                                order['id'],payment_id,event_id)
                    outcome='payment_attempt_failed_retryable'
            elif candidate['status'] in {'Captured','Refunded'}:
                if candidate['razorpay_payment_id']!=payment_id:
                    raise HTTPException(409,'A different payment already settled this delivery')
                outcome='already_captured'
            elif order['status'] not in {'Arrived','Paid'}:
                # Record the financial fact, while retaining the terminal order
                # and withholding unlock until an operator reconciles the parcel.
                settled=conn.execute("SELECT id FROM public.transactions WHERE order_id=%s AND status IN ('Captured','Refunded')",(order['id'],)).fetchone()
                if not settled:
                    conn.execute("UPDATE public.transactions SET status='Captured',razorpay_payment_id=%s,captured_at=now(),capture_webhook_event_id=%s WHERE id=%s",(payment_id,event_id,candidate['id']))
                outcome='requires_reconciliation'
            else:
                conn.execute("UPDATE public.transactions SET status='Captured',razorpay_payment_id=%s,captured_at=now(),capture_webhook_event_id=%s WHERE id=%s",(payment_id,event_id,candidate['id']))
                if order['status']=='Arrived':
                    conn.execute("UPDATE public.orders SET status='Paid',paid_at=now() WHERE id=%s",(order['id'],))
                    service.event(conn,order['id'],'Paid','Razorpay captured payment verified by the server')
                # Only a signed rover OTP2 redemption may enqueue an inner
                # unlock. Payment verification alone is not sufficient.
                outcome='captured_awaiting_pickup_otp'
        conn.execute('INSERT INTO hostelxpress_private.webhook_inbox(event_id,payload_sha256,event_type,payment_id,outcome) VALUES(%s,%s,%s,%s,%s)',(event_id,digest,event_type,payment_id,outcome))
        return {'received':True,'duplicate':False,'outcome':outcome}
