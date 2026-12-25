from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import psycopg
import pytest
from fastapi.testclient import TestClient
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from app import cli, payments, pickup_otp_store, service
from app.auth import Principal, current_user
from app.config import Settings
from app.main import create_app
from app.throttle import FailureThrottle

WEBHOOK_SECRET = 'v220-test-webhook-secret-never-a-real-credential'
DEVICE_SECRET = b'v220-test-device-secret-at-least-32-bytes'
OTP_SECRET = 'v220-test-otp2-secret-at-least-32-chars'


class RefundProvider:
    def __init__(self, qr_id: str):
        self.qr_id = qr_id
        self.status = 'captured'
        self.amount = 1000
        self.currency = 'INR'
        self.refund_status = 'processed'
        self.refund_amount = 1000
        self.refund_currency = 'INR'
        self.refund_payment_id = 'pay_v220_capture'

    def payment_and_qrs(self, payment_id, qr_id=None):
        return {
            'id': payment_id,
            'status': self.status,
            'captured': self.status == 'captured',
            'amount': self.amount,
            'currency': self.currency,
        }, [{'id': qr_id or self.qr_id}]

    def payment_matches_qr(self, payment_id, qr_id):
        return qr_id == self.qr_id

    def get_refund(self, refund_id):
        return {
            'id': refund_id,
            'payment_id': self.refund_payment_id,
            'status': self.refund_status,
            'amount': self.refund_amount,
            'currency': self.refund_currency,
        }


def _signed_webhook(client, body: dict, event_id: str | None = None):
    raw = json.dumps(body, separators=(',', ':')).encode()
    sig = hmac.new(WEBHOOK_SECRET.encode(), raw, hashlib.sha256).hexdigest()
    return client.post(
        '/webhooks/razorpay',
        content=raw,
        headers={
            'Content-Type': 'application/json',
            'X-Razorpay-Signature': sig,
            'X-Razorpay-Event-Id': event_id or str(uuid4()),
        },
    )


@pytest.mark.parametrize('url,expected', [
    ('https://rzp.io/i/abc123', True),
    ('https://razorpay.com/qr/1', True),
    ('https://api.razorpay.com/v1/payments/qr_codes/qr_1/image', True),
    ('https://rzp.io:443/i/abc123', True),
    ('https://evil.example/qr.png', False),
    ('https://razorpay.com.evil.example/qr.png', False),
    ('https://notrazorpay.com/qr.png', False),
    ('https://user:pass@rzp.io/i/abc', False),
    ('https://rzp.io/i/abc#frag', False),
    ('https://rzp.io:8443/i/abc', False),
    ('https://rzp.io/i/abc\\evil', False),
    ('https://rzp.io/i/abc def', False),
    ('http://rzp.io/i/abc', False),
    (None, False),
    ('', False),
])
def test_safe_qr_image_url_allowlist(url, expected):
    assert payments.safe_qr_image_url(url) is expected


@pytest.mark.parametrize('expires_at', [
    None,
    '',
    'not-a-timestamp',
    datetime(2026, 12, 25, 12, 0, 0),  # naive datetime
    datetime.now(timezone.utc) - timedelta(seconds=1),
])
def test_response_fails_closed_on_missing_or_unparseable_expiry(expires_at):
    payment = {
        'order_id': uuid4(),
        'razorpay_qr_id': 'qr_v220_expiry',
        'request_id': uuid4(),
        'amount': 1000,
        'currency': 'INR',
        'status': 'Pending',
        'provider_state': 'ready',
        'qr_image_url': 'https://rzp.io/i/valid',
        'expires_at': expires_at,
        'is_demo': False,
    }
    view = payments.response(payment)
    assert view['qr_image_url'] is None


def test_razorpay_provider_pools_httpx_client():
    settings = Settings(
        app_env='production',
        database_url='postgresql://localhost/unused_test',
        supabase_url='https://example.supabase.co',
        razorpay_key_id='rzp_test_pool_check',
        razorpay_key_secret='pool-secret',
        worker_enabled=False,
    )
    provider = payments.RazorpayProvider(settings)
    c1 = provider._get_client()
    c2 = provider._get_client()
    assert c1 is c2
    provider.close()
    assert provider._client is None


def test_refund_processed_blocks_otp2_and_rejects_pending_unlock(db, database_url):
    user, bot, order, qr = uuid4(), uuid4(), uuid4(), 'qr_v220_' + str(uuid4())
    with db.connection() as conn:
        conn.execute('INSERT INTO auth.users(id,raw_user_meta_data) VALUES(%s,%s)', (user, Jsonb({'name': 'Refund Test'})))
        conn.execute("INSERT INTO public.bots(id,status,last_seen_at,telemetry_observed_at,battery_level) VALUES(%s,'AT_HOSTEL',now(),now(),95)", (bot,))
        conn.execute('INSERT INTO hostelxpress_private.device_state(bot_id,clock_synchronized) VALUES(%s,true)', (bot,))
        conn.execute('INSERT INTO hostelxpress_private.device_credentials(bot_id,secret) VALUES(%s,%s)', (bot, DEVICE_SECRET))
        for bay in range(1, 4):
            conn.execute('INSERT INTO hostelxpress_private.compartment_state(bot_id,compartment_id,outer_closed,inner_closed,is_empty,observed_at) VALUES(%s,%s,true,true,%s,now())', (bot, bay, bay != 1))
        conn.execute("INSERT INTO public.orders(id,user_id,bot_id,compartment_id,status,destination_hostel_block) VALUES(%s,%s,%s,1,'Arrived','A')", (order, user, bot))
        conn.execute('INSERT INTO public.transactions(order_id,razorpay_qr_id) VALUES(%s,%s)', (order, qr))

    settings = Settings(
        app_env='production',
        database_url=database_url,
        supabase_url='https://example.supabase.co',
        razorpay_webhook_secret=WEBHOOK_SECRET,
        pickup_otp_secret=OTP_SECRET,
        worker_enabled=False,
        trusted_hosts='testserver',
    )
    with TestClient(create_app(settings)) as live:
        live.app.state.provider = RefundProvider(qr)
        live.app.dependency_overrides[current_user] = lambda: Principal(user, False)

        cap = _signed_webhook(live, {
            'event': 'payment.captured',
            'payload': {'payment': {'entity': {'id': 'pay_v220_capture'}}},
        })
        assert cap.status_code == 200, cap.text

        # Seed a pending unlock command to verify refund rejects it too.
        with db.connection() as conn:
            conn.execute(
                "INSERT INTO hostelxpress_private.command_outbox(order_id,bot_id,compartment,command,is_demo,status) "
                "VALUES(%s,%s,1,'unlock_inner',false,'pending')",
                (order, bot),
            )

        # Bad refund amount (>1000) is rejected fail-closed.
        live.app.state.provider.refund_amount = 1500
        bad = _signed_webhook(live, {
            'event': 'refund.processed',
            'payload': {'refund': {'entity': {'id': 'rfnd_v220_bad', 'payment_id': 'pay_v220_capture'}}},
        })
        assert bad.status_code == 400

        # Valid processed refund transitions tx to Refunded and blocks OTP2/unlock.
        live.app.state.provider.refund_amount = 1000
        ok = _signed_webhook(live, {
            'event': 'refund.processed',
            'payload': {'refund': {'entity': {'id': 'rfnd_v220_ok', 'payment_id': 'pay_v220_capture'}}},
        })
        assert ok.status_code == 200, ok.text
        assert ok.json()['outcome'] == 'refund_processed_unlock_blocked'

        # Duplicate refund webhook is idempotent.
        dup = _signed_webhook(live, {
            'event': 'refund.processed',
            'payload': {'refund': {'entity': {'id': 'rfnd_v220_other', 'payment_id': 'pay_v220_capture'}}},
        })
        assert dup.status_code == 200 and dup.json()['outcome'] == 'already_refunded'

        # Post-refund OTP2 issuance MUST be blocked.
        otp_resp = live.post(f'/v1/orders/{order}/pickup-otp')
        assert otp_resp.status_code == 409

        with db.connection() as conn:
            assert conn.execute('SELECT status FROM public.transactions WHERE order_id=%s', (order,)).fetchone()['status'] == 'Refunded'
            cmd = conn.execute("SELECT status,last_error FROM hostelxpress_private.command_outbox WHERE order_id=%s AND command='unlock_inner'", (order,)).fetchone()
            assert cmd['status'] == 'rejected' and cmd['last_error'] == 'payment_refunded'
            o = service.own_order(conn, order, user)
            assert o['pickup_state'] == 'reconciliation_required'


def test_production_blocks_simpaid_docs_and_sets_hsts(db, database_url):
    user = uuid4()
    with db.connection() as conn:
        conn.execute('INSERT INTO auth.users(id,raw_user_meta_data) VALUES(%s,%s)', (user, Jsonb({'name': 'Prod Student'})))
    settings = Settings(
        app_env='production',
        database_url=database_url,
        supabase_url='https://example.supabase.co',
        worker_enabled=False,
        trusted_hosts='testserver',
    )
    with TestClient(create_app(settings)) as live:
        live.app.dependency_overrides[current_user] = lambda: Principal(user, False)
        resp = live.post(f'/v1/pilot/orders/{uuid4()}/pay')
        assert resp.status_code == 403
        assert live.get('/docs').status_code == 404
        assert live.get('/redoc').status_code == 404
        assert live.get('/openapi.json').status_code == 404
        health = live.get('/health')
        assert health.status_code == 200
        assert 'max-age=31536000' in health.headers.get('strict-transport-security', '')


def test_courier_display_and_pilot_token_throttle_before_db(db, database_url, monkeypatch):
    settings = Settings(
        app_env='production',
        database_url=database_url,
        supabase_url='https://example.supabase.co',
        pickup_otp_secret=OTP_SECRET,
        worker_enabled=False,
        trusted_hosts='testserver',
    )
    with TestClient(create_app(settings)) as live:
        live.app.state.device_throttle = FailureThrottle(limit=2)
        live.app.state.pilot_throttle = FailureThrottle(limit=2)
        path = f'/v1/devices/{uuid4()}/courier-code/display'
        bad_headers = {'Content-Type': 'application/json', 'X-Device-Timestamp': '0', 'X-Device-Signature': '0' * 64}
        assert live.post(path, content=b'{}', headers=bad_headers).status_code == 401
        assert live.post(path, content=b'{}', headers=bad_headers).status_code == 401

        db_calls = 0
        orig_conn = live.app.state.db.connection
        def counted_conn():
            nonlocal db_calls
            db_calls += 1
            return orig_conn()
        monkeypatch.setattr(live.app.state.db, 'connection', counted_conn)
        assert live.post(path, content=b'{}', headers=bad_headers).status_code == 429
        assert db_calls == 0

        # Pilot merchant token brute-force also throttles before DB.
        assert live.get('/v1/pilot/merchant/orders', headers={'X-Pilot-Token': 'wrong-1'}).status_code == 401
        assert live.get('/v1/pilot/merchant/orders', headers={'X-Pilot-Token': 'wrong-2'}).status_code == 401
        db_calls = 0
        assert live.get('/v1/pilot/merchant/orders', headers={'X-Pilot-Token': 'wrong-3'}).status_code == 429
        assert db_calls == 0


def test_serialize_orders_batches_queries_without_n_plus_1(db):
    user, bot = uuid4(), uuid4()
    order_ids = []
    with db.connection() as conn:
        conn.execute('INSERT INTO auth.users(id,raw_user_meta_data) VALUES(%s,%s)', (user, Jsonb({'name': 'Batch User'})))
        conn.execute("INSERT INTO public.bots(id,status,last_seen_at,battery_level) VALUES(%s,'TRANSIT',now(),80)", (bot,))
        for idx in range(10):
            oid = uuid4()
            order_ids.append(oid)
            if idx >= 3:
                conn.execute(
                    "INSERT INTO public.orders(id,user_id,bot_id,compartment_id,status,destination_hostel_block,parcel_label,is_demo,completed_at,compartment_released_at) "
                    "VALUES(%s,%s,%s,%s,'Completed','A',%s,true,now(),now())",
                    (oid, user, bot, (idx % 3) + 1, f'Parcel {idx}'),
                )
            else:
                conn.execute(
                    "INSERT INTO public.orders(id,user_id,bot_id,compartment_id,status,destination_hostel_block,parcel_label,is_demo) "
                    "VALUES(%s,%s,%s,%s,'Transit','A',%s,true)",
                    (oid, user, bot, (idx % 3) + 1, f'Parcel {idx}'),
                )
            conn.execute("INSERT INTO public.order_events(order_id,status,label) VALUES(%s,'Pending','Booked')", (oid,))
            conn.execute("INSERT INTO public.transactions(order_id,razorpay_qr_id,is_demo) VALUES(%s,%s,true)", (oid, 'demo_qr_' + str(uuid4())))

    class CountingConn:
        def __init__(self, inner):
            self._inner = inner
            self.count = 0
        def execute(self, *args, **kwargs):
            self.count += 1
            return self._inner.execute(*args, **kwargs)

    with db.connection() as conn:
        rows = conn.execute('SELECT * FROM public.orders WHERE user_id=%s ORDER BY created_at DESC', (user,)).fetchall()
        counter = CountingConn(conn)
        items = service.serialize_orders(counter, rows)
        assert len(items) == 10
        assert counter.count <= 4, f'Expected <=4 batched queries for 10 orders, got {counter.count}'
        assert all(item['payment_status'] == 'Pending' and len(item['timeline']) == 1 for item in items)
        assert all('idempotency_key' not in item and 'request_fingerprint' not in item for item in items)


def test_safe_bot_rejects_future_timestamps_and_allows_small_skew(db):
    bot = uuid4()
    with db.connection() as conn:
        conn.execute("INSERT INTO public.bots(id,status,last_seen_at,telemetry_observed_at,battery_level) VALUES(%s,'IDLE_AT_GATE',now(),now(),90)", (bot,))
        conn.execute('INSERT INTO hostelxpress_private.device_state(bot_id,clock_synchronized) VALUES(%s,true)', (bot,))
        for bay in range(1, 4):
            conn.execute('INSERT INTO hostelxpress_private.compartment_state(bot_id,compartment_id,outer_closed,inner_closed,is_empty,observed_at) VALUES(%s,%s,true,true,true,now())', (bot, bay))
        row = conn.execute('SELECT * FROM public.bots WHERE id=%s', (bot,)).fetchone()
        assert service.safe_bot(conn, row) is True
        # 3s future skew allowed
        conn.execute("UPDATE public.bots SET telemetry_observed_at=now()+interval '3 seconds' WHERE id=%s", (bot,))
        row = conn.execute('SELECT * FROM public.bots WHERE id=%s', (bot,)).fetchone()
        assert service.safe_bot(conn, row) is True
        # 30s future skew rejected
        conn.execute("UPDATE public.bots SET telemetry_observed_at=now()+interval '30 seconds' WHERE id=%s", (bot,))
        row = conn.execute('SELECT * FROM public.bots WHERE id=%s', (bot,)).fetchone()
        assert service.safe_bot(conn, row) is False


def test_reconcile_order_cli_actions_and_audit_events(db, database_url):
    user, bot, order = uuid4(), uuid4(), uuid4()
    with db.connection() as conn:
        conn.execute('INSERT INTO auth.users(id,raw_user_meta_data) VALUES(%s,%s)', (user, Jsonb({'name': 'CLI Test'})))
        conn.execute("INSERT INTO public.bots(id,status,last_seen_at,is_demo) VALUES(%s,'AT_HOSTEL',now(),false)", (bot,))
        conn.execute("INSERT INTO public.orders(id,user_id,bot_id,compartment_id,status,destination_hostel_block,is_demo) VALUES(%s,%s,%s,1,'Arrived','A',false)", (order, user, bot))
        conn.execute(
            "INSERT INTO public.transactions(order_id,razorpay_qr_id,provider_state,status,is_demo,expires_at) "
            "VALUES(%s,%s,'ready','Pending',false,now()-interval '20 minutes')",
            (order, 'qr_cli_expired_' + str(uuid4())),
        )
    with psycopg.connect(database_url, row_factory=dict_row) as conn:
        inspected = cli.reconcile_order(conn, order, 'inspect')
        assert inspected['order']['status'] == 'Arrived'
        assert len(inspected['transactions']) == 1

        with pytest.raises(SystemExit):
            cli.reconcile_order(conn, order, 'reset-expired-qr', confirm=False, reason='missing confirm flag')

        reset = cli.reconcile_order(conn, order, 'reset-expired-qr', confirm=True, reason='Verified unpaid in Razorpay')
        assert reset['action'] == 'reset-expired-qr'
        tx_status = conn.execute('SELECT status,provider_state FROM public.transactions WHERE order_id=%s', (order,)).fetchone()
        assert tx_status['status'] == 'Failed' and tx_status['provider_state'] == 'failed'
        ev = conn.execute('SELECT label FROM public.order_events WHERE order_id=%s', (order,)).fetchone()
        assert 'reset-expired-qr' in ev['label']

        # Insert a stuck creating intent and reset it too.
        conn.execute(
            "INSERT INTO public.transactions(order_id,provider_state,status,is_demo,expires_at) "
            "VALUES(%s,'creating','Pending',false,now()+interval '10 minutes')",
            (order,),
        )
        stuck = cli.reconcile_order(conn, order, 'reset-stuck-creating', confirm=True, reason='Timeout confirmed no QR')
        assert stuck['action'] == 'reset-stuck-creating'
