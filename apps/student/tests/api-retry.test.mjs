import test from 'node:test';
import assert from 'node:assert/strict';
import module from 'node:module';

// Stub native/SDK imports so we can test the real apps/student/src/api.ts directly in Node.
module.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'expo-crypto' || specifier === '@supabase/supabase-js') {
      return {url: `stub:${specifier}`, shortCircuit: true};
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === 'stub:expo-crypto') {
      return {format: 'module', source: 'export const randomUUID = () => "00000000-0000-4000-8000-000000000000";', shortCircuit: true};
    }
    if (url === 'stub:@supabase/supabase-js') {
      return {format: 'module', source: 'export const createClient = () => ({});', shortCircuit: true};
    }
    return nextLoad(url, context);
  },
});

const {ApiError, DEFAULT_TIMEOUT_MS, MAX_GET_RETRIES, request} = await import('../src/api.ts');

function mockResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

test('default timeout accommodates Render Free cold starts (35s)', () => {
  assert.equal(DEFAULT_TIMEOUT_MS, 35_000);
  assert.equal(MAX_GET_RETRIES, 2);
});

test('idempotent GET retries on 503/502/504 and succeeds once recovered', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    if (calls === 1) return mockResponse(503, {detail: 'waking up'});
    if (calls === 2) return mockResponse(502, {detail: 'bad gateway'});
    return mockResponse(200, {items: []});
  };
  try {
    const result = await request('/v1/orders', 'tok', {retryBaseDelayMs: 0});
    assert.deepEqual(result, {items: []});
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('idempotent GET retries on transient network failure and stops after MAX_GET_RETRIES', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    throw new TypeError('network down');
  };
  try {
    await assert.rejects(
      () => request('/v1/orders', 'tok', {retryBaseDelayMs: 0}),
      err => err instanceof ApiError && err.status === 0,
    );
    assert.equal(calls, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('idempotent GET does not retry non-retryable client or 500 errors', async () => {
  const originalFetch = globalThis.fetch;
  for (const status of [400, 401, 403, 404, 500]) {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return mockResponse(status, {detail: 'nope'});
    };
    try {
      await assert.rejects(
        () => request('/v1/orders', 'tok', {retryBaseDelayMs: 0}),
        err => err instanceof ApiError && err.status === status,
      );
      assert.equal(calls, 1, `status ${status} must not retry`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
});

test('non-idempotent mutations (POST/PATCH/DELETE) are NEVER retried even on 503 or network error', async () => {
  const originalFetch = globalThis.fetch;
  for (const method of ['POST', 'PATCH', 'DELETE', 'post']) {
    let calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return mockResponse(503, {detail: 'unavailable'});
    };
    try {
      await assert.rejects(
        () => request('/v1/orders', 'tok', {method, body: {a: 1}, retries: 2, retryBaseDelayMs: 0}),
        err => err instanceof ApiError && err.status === 503,
      );
      assert.equal(calls, 1, `${method} must never retry on 503`);
    } finally {
      globalThis.fetch = originalFetch;
    }

    calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      throw new TypeError('socket hangup');
    };
    try {
      await assert.rejects(
        () => request('/v1/orders', 'tok', {method, retries: 2, retryBaseDelayMs: 0}),
        err => err instanceof ApiError && err.status === 0,
      );
      assert.equal(calls, 1, `${method} must never retry on network error`);
    } finally {
      globalThis.fetch = originalFetch;
    }
  }
});

test('GET timeout aborts and retries with the configured timeoutMs', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (_url, init) => {
    calls += 1;
    if (calls === 1) {
      return await new Promise((_resolve, reject) => {
        init.signal.addEventListener('abort', () => {
          const abortErr = new Error('Aborted');
          abortErr.name = 'AbortError';
          reject(abortErr);
        });
      });
    }
    return mockResponse(200, {ok: true});
  };
  try {
    const result = await request('/v1/me', 'tok', {timeoutMs: 25, retryBaseDelayMs: 0});
    assert.deepEqual(result, {ok: true});
    assert.equal(calls, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
