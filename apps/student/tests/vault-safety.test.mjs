import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLOCK_SKEW_MS,
  derivePickupState,
  isBotTelemetryStale,
  isExpiresAtExpired,
  isSafeRazorpayQrUrl,
} from '../src/model.ts';

test('isSafeRazorpayQrUrl allows only clean HTTPS Razorpay hosts', () => {
  const valid = [
    'https://rzp.io/i/abc123',
    'https://razorpay.com/qr/test',
    'https://api.razorpay.com/v1/payments/qr_codes/qr_123/image',
    'https://cdn.razorpay.com/static/qr.png',
    'https://sub.api.razorpay.com/image.png?token=abc',
    'https://API.RAZORPAY.COM/qr.png',
  ];
  for (const url of valid) {
    assert.equal(isSafeRazorpayQrUrl(url), true, `expected valid: ${url}`);
  }
});

test('isSafeRazorpayQrUrl rejects HTTP, userinfo, custom ports, phishing hosts, control chars, and malformed URLs', () => {
  const rejected = [
    null,
    undefined,
    '',
    '   ',
    'not-a-url',
    'http://rzp.io/i/abc123',
    'http://api.razorpay.com/qr.png',
    'javascript:alert(1)',
    'upi://pay?pa=test@upi',
    'data:image/png;base64,AAAA',
    'https://user:pass@rzp.io/i/abc123',
    'https://user@api.razorpay.com/qr.png',
    'https://razorpay.com@evil.example/qr.png',
    'https://rzp.io.evil.example/qr.png',
    'https://evil-razorpay.com/qr.png',
    'https://razorpay.com./qr.png',
    'https://api.razorpay.com:8443/qr.png',
    'https://evil.example/https://api.razorpay.com/qr.png',
    'https://api.razorpay.com/qr.png\nX-Bad: 1',
    'https://api.razorpay.com/qr.png\r\n',
    'https://api.razorpay.com/qr\u0000.png',
    'https://api.razorpay.com/qr name.png',
    'https://api.razorpay.com\\@evil.example/qr.png',
  ];
  for (const url of rejected) {
    assert.equal(isSafeRazorpayQrUrl(url), false, `expected rejected: ${String(url)}`);
  }
});

test('isExpiresAtExpired fails closed on missing or unparseable timestamps in real mode', () => {
  const now = Date.parse('2026-12-25T10:00:00Z');
  assert.equal(isExpiresAtExpired(null, now, true), true);
  assert.equal(isExpiresAtExpired(undefined, now, true), true);
  assert.equal(isExpiresAtExpired('', now, true), true);
  assert.equal(isExpiresAtExpired('   ', now, true), true);
  assert.equal(isExpiresAtExpired('not-a-date', now, true), true);
  assert.equal(isExpiresAtExpired(new Date(now - 1).toISOString(), now, true), true);
  assert.equal(isExpiresAtExpired(new Date(now).toISOString(), now, true), true);
  assert.equal(isExpiresAtExpired(new Date(now + 1000).toISOString(), now, true), false);

  // Explicit non-real/demo mode keeps missing expiry non-expired when failClosed=false.
  assert.equal(isExpiresAtExpired(null, now, false), false);
  assert.equal(isExpiresAtExpired('not-a-date', now, false), false);
  assert.equal(isExpiresAtExpired(new Date(now - 1).toISOString(), now, false), true);
  assert.equal(isExpiresAtExpired(new Date(now + 1000).toISOString(), now, false), false);
});

test('clock-skew grace window allows up to 5s ahead and rejects beyond 5s', () => {
  assert.equal(CLOCK_SKEW_MS, 5_000);
  const now = Date.parse('2026-12-25T10:00:00Z');
  const paidOrder = {
    status: 'Paid',
    pickup_state: 'open',
    bot: {
      id: 'rover-1',
      status: 'AT_HOSTEL',
      last_seen_at: new Date(now + 5_000).toISOString(),
      telemetry_observed_at: new Date(now + 3_000).toISOString(),
    },
  };
  assert.equal(derivePickupState(paidOrder, 'real', now), 'open');
  assert.equal(isBotTelemetryStale(paidOrder.bot, 'real', now), false);

  const tooFarAhead = {
    ...paidOrder,
    bot: {
      ...paidOrder.bot,
      last_seen_at: new Date(now + 5_001).toISOString(),
    },
  };
  assert.equal(derivePickupState(tooFarAhead, 'real', now), 'not_ready');
  assert.equal(isBotTelemetryStale(tooFarAhead.bot, 'real', now), true);
});

test('isBotTelemetryStale enforces telemetry_observed_at in real mode matching derivePickupState', () => {
  const now = Date.parse('2026-12-25T10:00:00Z');
  const freshSeen = new Date(now - 2_000).toISOString();
  const staleObs = new Date(now - 15_001).toISOString();
  const freshObs = new Date(now - 2_000).toISOString();

  assert.equal(isBotTelemetryStale(null, 'real', now), true);
  assert.equal(isBotTelemetryStale({last_seen_at: freshSeen, telemetry_observed_at: null}, 'real', now), true);
  assert.equal(isBotTelemetryStale({last_seen_at: freshSeen, telemetry_observed_at: staleObs}, 'real', now), true);
  assert.equal(isBotTelemetryStale({last_seen_at: freshSeen, telemetry_observed_at: freshObs}, 'real', now), false);

  // Simulated modes only require fresh last_seen_at.
  assert.equal(isBotTelemetryStale({last_seen_at: freshSeen, telemetry_observed_at: null}, 'demo', now), false);
  assert.equal(isBotTelemetryStale({last_seen_at: freshSeen, telemetry_observed_at: null}, 'qa-preview', now), false);
  assert.equal(isBotTelemetryStale({last_seen_at: staleObs, telemetry_observed_at: freshObs}, 'demo', now), true);

  // Matches derivePickupState when last_seen_at is fresh but telemetry_observed_at is stale.
  const order = {
    status: 'Paid',
    pickup_state: 'open',
    bot: {last_seen_at: freshSeen, telemetry_observed_at: staleObs, status: 'AT_HOSTEL', id: 'r1'},
  };
  assert.equal(isBotTelemetryStale(order.bot, 'real', now), true);
  assert.equal(derivePickupState(order, 'real', now), 'not_ready');
});
