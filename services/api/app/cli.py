"""Operator-only CLI for device provisioning and safe order reconciliation.

Never expose these commands as student APIs. Run with the owner/admin
DATABASE_URL (never `hostelxpress_api`).
"""
from __future__ import annotations

import argparse
import json
import os
import secrets
from datetime import datetime, timezone
from uuid import UUID

import psycopg
from psycopg.rows import dict_row


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _provision_bot(conn, bot_id: UUID, rotate: bool, parser: argparse.ArgumentParser) -> dict:
    secret = secrets.token_urlsafe(48)
    existing = conn.execute('SELECT is_demo FROM public.bots WHERE id=%s FOR UPDATE', (bot_id,)).fetchone()
    if existing and existing['is_demo']:
        parser.error('A demo bot cannot be provisioned for live hardware')
    if conn.execute('SELECT 1 FROM hostelxpress_private.device_credentials WHERE bot_id=%s', (bot_id,)).fetchone() and not rotate:
        parser.error('Credential already exists; --rotate is required to replace it')
    conn.execute('INSERT INTO public.bots(id) VALUES(%s) ON CONFLICT DO NOTHING', (bot_id,))
    conn.execute('INSERT INTO hostelxpress_private.device_state(bot_id) VALUES(%s) ON CONFLICT DO NOTHING', (bot_id,))
    for compartment in range(1, 4):
        conn.execute(
            'INSERT INTO hostelxpress_private.compartment_state(bot_id,compartment_id) VALUES(%s,%s) ON CONFLICT DO NOTHING',
            (bot_id, compartment),
        )
    conn.execute(
        'INSERT INTO hostelxpress_private.device_credentials(bot_id,secret) VALUES(%s,%s) '
        'ON CONFLICT(bot_id) DO UPDATE SET secret=EXCLUDED.secret,enabled=true',
        (bot_id, secret.encode()),
    )
    # This is the sole intentional secret output, for an operator provisioning a
    # connector. Protect the receiving terminal/file and do not put it in Git.
    return {
        'bot_id': str(bot_id),
        'device_secret': secret,
        'warning': 'Save this once in the device secret store; never share student or Supabase credentials',
    }


def _reconcile_label(action: str, reason: str) -> str:
    clean = ' '.join((reason or '').split())
    prefix = f'Operator {action}: '
    return (prefix + clean)[:200] if clean else (prefix + 'manual reconciliation')[:200]


def reconcile_order(conn, order_id: UUID, action: str, *, confirm: bool = False, reason: str = '') -> dict:
    """Owner-only inspection and explicit, audited recovery for stuck payment/OTP states."""
    if action != 'inspect' and not confirm:
        raise SystemExit(f'--confirm is required for mutating action {action}')
    if action != 'inspect' and len((reason or '').strip()) < 5:
        raise SystemExit('--reason (min 5 chars) is required for mutating actions')

    order = conn.execute('SELECT * FROM public.orders WHERE id=%s FOR UPDATE', (order_id,)).fetchone()
    if not order:
        raise SystemExit(f'Order not found: {order_id}')

    txs = conn.execute(
        'SELECT id,status,provider_state,razorpay_qr_id,razorpay_payment_id,amount,currency,is_demo,expires_at,captured_at,created_at '
        'FROM public.transactions WHERE order_id=%s ORDER BY created_at DESC,id DESC LIMIT 5',
        (order_id,),
    ).fetchall()
    otp = conn.execute(
        'SELECT bot_id,compartment,issued_at,expires_at,attempts,consumed_at '
        'FROM hostelxpress_private.pickup_otp_challenges WHERE order_id=%s',
        (order_id,),
    ).fetchone()
    commands = conn.execute(
        'SELECT id,command,status,attempts,issued_at,expires_at,acknowledged_at,last_error '
        'FROM hostelxpress_private.command_outbox WHERE order_id=%s ORDER BY issued_at DESC',
        (order_id,),
    ).fetchall()

    if action == 'inspect':
        return {
            'action': 'inspect',
            'order': {
                'id': str(order['id']),
                'status': order['status'],
                'bot_id': str(order['bot_id']) if order['bot_id'] else None,
                'compartment_id': order['compartment_id'],
                'is_demo': order['is_demo'],
                'compartment_released_at': order['compartment_released_at'].isoformat() if order['compartment_released_at'] else None,
            },
            'transactions': [
                {
                    'id': str(t['id']),
                    'status': t['status'],
                    'provider_state': t['provider_state'],
                    'razorpay_qr_id': t['razorpay_qr_id'],
                    'razorpay_payment_id': t['razorpay_payment_id'],
                    'amount': t['amount'],
                    'currency': t['currency'],
                    'is_demo': t['is_demo'],
                    'expires_at': t['expires_at'].isoformat() if t['expires_at'] else None,
                }
                for t in txs
            ],
            'pickup_otp2': (
                {
                    'issued_at': otp['issued_at'].isoformat(),
                    'expires_at': otp['expires_at'].isoformat(),
                    'attempts': otp['attempts'],
                    'consumed': otp['consumed_at'] is not None,
                    'expired': otp['expires_at'] <= _now(),
                }
                if otp else None
            ),
            'commands': [
                {
                    'id': str(c['id']),
                    'command': c['command'],
                    'status': c['status'],
                    'attempts': c['attempts'],
                    'last_error': c['last_error'],
                }
                for c in commands
            ],
        }

    if order['is_demo']:
        raise SystemExit('Refusing mutating reconciliation on a demo order')

    if action == 'reset-expired-qr':
        if order['status'] != 'Arrived':
            raise SystemExit(f'Order must be Arrived to reset an expired QR (got {order["status"]})')
        latest = txs[0] if txs else None
        if not latest or latest['is_demo'] or latest['status'] != 'Pending' or latest['provider_state'] != 'ready':
            raise SystemExit('Latest transaction is not a ready Pending live QR intent')
        if not latest['expires_at'] or latest['expires_at'] > _now():
            raise SystemExit('Latest QR has not expired yet; refusing reset')
        conn.execute(
            "UPDATE public.transactions SET status='Failed',provider_state='failed' WHERE id=%s",
            (latest['id'],),
        )
        label = _reconcile_label('reset-expired-qr', reason)
        conn.execute('INSERT INTO public.order_events(order_id,status,label) VALUES(%s,%s,%s)',
                     (order_id, order['status'], label))
        return {'action': action, 'order_id': str(order_id), 'transaction_id': str(latest['id']), 'audit_event': label}

    if action == 'reset-stuck-creating':
        latest = txs[0] if txs else None
        if (not latest or latest['is_demo'] or latest['status'] != 'Pending'
                or latest['provider_state'] != 'creating' or latest['razorpay_qr_id'] is not None):
            raise SystemExit('Latest transaction is not a stuck creating intent without a QR ID')
        conn.execute(
            "UPDATE public.transactions SET status='Failed',provider_state='failed' WHERE id=%s",
            (latest['id'],),
        )
        label = _reconcile_label('reset-stuck-creating', reason)
        conn.execute('INSERT INTO public.order_events(order_id,status,label) VALUES(%s,%s,%s)',
                     (order_id, order['status'], label))
        return {'action': action, 'order_id': str(order_id), 'transaction_id': str(latest['id']), 'audit_event': label}

    if action == 'reset-otp2':
        if order['status'] != 'Paid':
            raise SystemExit(f'Order must be Paid to reset OTP2 (got {order["status"]})')
        settled = conn.execute(
            "SELECT status FROM public.transactions WHERE order_id=%s AND status IN ('Captured','Refunded') LIMIT 1",
            (order_id,),
        ).fetchone()
        if not settled or settled['status'] != 'Captured':
            raise SystemExit('Order must have a Captured (unrefunded) payment to reset OTP2')
        if any(c['command'] == 'unlock_inner' for c in commands):
            raise SystemExit('Refusing OTP2 reset after an unlock_inner command already exists')
        if not otp:
            raise SystemExit('No pickup OTP2 challenge exists for this order')
        if otp['consumed_at'] is not None:
            raise SystemExit('Refusing OTP2 reset: challenge was already consumed')
        conn.execute('DELETE FROM hostelxpress_private.pickup_otp_challenges WHERE order_id=%s AND consumed_at IS NULL',
                     (order_id,))
        label = _reconcile_label('reset-otp2', reason)
        conn.execute('INSERT INTO public.order_events(order_id,status,label) VALUES(%s,%s,%s)',
                     (order_id, order['status'], label))
        return {'action': action, 'order_id': str(order_id), 'audit_event': label}

    raise SystemExit(f'Unknown action: {action}')


def main():
    parser = argparse.ArgumentParser(description='Hostelxpress operator-only CLI')
    sub = parser.add_subparsers(dest='command', required=True)

    prov = sub.add_parser('provision-bot', help='Provision an authenticated Hostelxpress hardware connector')
    prov.add_argument('--bot-id', required=True, type=UUID)
    prov.add_argument('--rotate', action='store_true', help='Explicitly replace an existing device credential')

    rec = sub.add_parser('reconcile-order', help='Inspect or explicitly recover stuck QR/OTP2 order states')
    rec.add_argument('--order-id', required=True, type=UUID)
    rec.add_argument('--action', choices=['inspect', 'reset-expired-qr', 'reset-stuck-creating', 'reset-otp2'], default='inspect')
    rec.add_argument('--confirm', action='store_true', help='Required for any mutating reconciliation action')
    rec.add_argument('--reason', default='', help='Short operator audit reason (required for mutating actions)')

    args = parser.parse_args()
    database_url = os.environ.get('DATABASE_URL')
    if not database_url:
        parser.error('DATABASE_URL is required')

    with psycopg.connect(database_url, row_factory=dict_row) as conn:
        if args.command == 'provision-bot':
            result = _provision_bot(conn, args.bot_id, args.rotate, parser)
        else:
            result = reconcile_order(conn, args.order_id, args.action, confirm=args.confirm, reason=args.reason)
    print(json.dumps(result))


if __name__ == '__main__':
    main()
