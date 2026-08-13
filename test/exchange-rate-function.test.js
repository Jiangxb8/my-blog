'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const route = import('../functions/api/exchange-rate.js');

function memoryCache() {
  const entries = new Map();
  const key = request => typeof request === 'string' ? request : request.url;
  return {
    entries,
    async match(request) { return entries.get(key(request))?.clone(); },
    async put(request, response) { entries.set(key(request), response.clone()); }
  };
}

function exchangeContext(query, fetcher, cache, timeoutMs = 50) {
  const pending = [];
  return {
    request: new Request(`https://uriosh.com/api/exchange-rate${query}`),
    data: {
      fetch: fetcher || (() => { throw new Error('must not fetch'); }),
      cache,
      timeoutMs
    },
    waitUntil(promise) { pending.push(promise); },
    pending
  };
}

function successfulRateFetch(rate = 0.1392, date = '2026-08-13') {
  return async (url, options) => {
    assert.equal(String(url), 'https://api.frankfurter.dev/v2/rates?base=CNY&quotes=USD');
    assert.equal(options.headers.accept, 'application/json');
    assert.equal(options.signal.aborted, false);
    return Response.json([{ date, base: 'CNY', quote: 'USD', rate }]);
  };
}

function assertJsonHeaders(response, cacheControl) {
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.equal(response.headers.get('cache-control'), cacheControl);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
}

test('rejects invalid and same currencies without an upstream fetch', async () => {
  const { onRequestGet } = await route;
  let calls = 0;
  const fetcher = async () => { calls += 1; };
  const invalid = await onRequestGet(exchangeContext('?base=BTC&quote=USD', fetcher));
  const lowercase = await onRequestGet(exchangeContext('?base=cny&quote=USD', fetcher));
  const same = await onRequestGet(exchangeContext('?base=CNY&quote=CNY', fetcher));
  const missing = await onRequestGet(exchangeContext('?base=CNY', fetcher));

  assert.equal(invalid.status, 400);
  assert.equal(lowercase.status, 400);
  assert.equal(same.status, 400);
  assert.equal(missing.status, 400);
  assert.equal(calls, 0);
  assertJsonHeaders(invalid, 'no-store');
  assertJsonHeaders(same, 'no-store');
});

test('caches a normalized dated rate under the normalized pair key', async () => {
  const { onRequestGet } = await route;
  const cache = memoryCache();
  const firstContext = exchangeContext('?noise=1&quote=USD&base=CNY', successfulRateFetch(), cache);
  const first = await onRequestGet(firstContext);
  assert.equal(first.status, 200);
  assertJsonHeaders(first, 'public, max-age=3600');
  assert.deepEqual(await first.json(), { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 });
  await Promise.all(firstContext.pending);

  const second = await onRequestGet(exchangeContext('?base=CNY&quote=USD', () => { throw new Error('cache miss'); }, cache));
  assert.equal(second.status, 200);
  assert.deepEqual(await second.json(), { date: '2026-08-13', base: 'CNY', quote: 'USD', rate: 0.1392 });
  assert.deepEqual([...cache.entries.keys()], ['https://uriosh.com/api/exchange-rate?base=CNY&quote=USD']);
});

test('uses a separate cache entry and upstream request for the next pair', async () => {
  const { onRequestGet } = await route;
  const cache = memoryCache();
  const cnyUsd = exchangeContext('?base=CNY&quote=USD', successfulRateFetch(), cache);
  await onRequestGet(cnyUsd);
  await Promise.all(cnyUsd.pending);

  let requested = '';
  const cnyEur = exchangeContext('?base=CNY&quote=EUR', async url => {
    requested = String(url);
    return Response.json([{ date: '2026-08-13', base: 'CNY', quote: 'EUR', rate: 0.1191 }]);
  }, cache);
  const response = await onRequestGet(cnyEur);
  await Promise.all(cnyEur.pending);

  assert.equal(requested, 'https://api.frankfurter.dev/v2/rates?base=CNY&quotes=EUR');
  assert.deepEqual(await response.json(), { date: '2026-08-13', base: 'CNY', quote: 'EUR', rate: 0.1191 });
  assert.equal(cache.entries.size, 2);
});

test('does not cache non-OK, malformed, or thrown upstream failures', async () => {
  const { onRequestGet } = await route;
  const cases = [
    async () => new Response('unavailable', { status: 503 }),
    async () => Response.json([{ date: '2026-08-13', base: 'CNY', quote: 'USD', rate: -1 }]),
    async () => { throw new Error('network down'); }
  ];

  for (const fetcher of cases) {
    const cache = memoryCache();
    const context = exchangeContext('?base=CNY&quote=USD', fetcher, cache);
    const response = await onRequestGet(context);
    await Promise.all(context.pending);
    assert.equal(response.status, 502);
    assertJsonHeaders(response, 'no-store');
    assert.equal(cache.entries.size, 0);
  }
});

test('times out both pre-header fetches and stalled response JSON bodies', async () => {
  const { onRequestGet } = await route;
  const preHeader = await onRequestGet(exchangeContext('?base=CNY&quote=USD', (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }), null, 15));
  const postHeader = await onRequestGet(exchangeContext('?base=CNY&quote=EUR', async () => ({
    ok: true,
    json: () => new Promise(() => {})
  }), null, 15));

  assert.equal(preHeader.status, 504);
  assert.equal(postHeader.status, 504);
  assertJsonHeaders(preHeader, 'no-store');
  assertJsonHeaders(postHeader, 'no-store');
});
