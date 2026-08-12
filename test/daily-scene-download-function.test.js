'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const route = import('../functions/api/daily-scene/download.js');

let call = 0;
function remoteInfo() {
  return { query: { pages: [{ title: 'File:Lake.jpg', imageinfo: [{
    width: 4000,
    height: 2500,
    thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg',
    url: 'https://upload.wikimedia.org/lake.jpg',
    descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg',
    mime: 'image/jpeg',
    mediatype: 'BITMAP',
    metadata: [],
    extmetadata: {}
  }] }] } };
}

async function sequencedWikimediaAndImageFetcher(_url, options = {}) {
  call += 1;
  if (call === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
  if (call === 2) return Response.json(remoteInfo());
  assert.equal(options.signal instanceof AbortSignal, true);
  return new Response('image-bytes', { headers: { 'content-type': 'image/jpeg' } });
}

test('streams the remote original as a safe attachment', async () => {
  call = 0;
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-12'),
    data: { fetch: sequencedWikimediaAndImageFetcher },
    env: {}
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition'), /^attachment; filename="uriosh-daily-scene-2026-08-12-/);
  assert.equal(response.headers.get('content-type'), 'image/jpeg');
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(await response.text(), 'image-bytes');
});

test('rejects an invalid date with security headers and no upstream request', async () => {
  const { onRequestGet } = await route;
  let fetched = false;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-02-30'),
    data: { fetch: async () => { fetched = true; } }
  });

  assert.equal(response.status, 400);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(fetched, false);
});

test('redirects to the dated local fallback when Wikimedia fails', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-13'),
    data: { fetch: async () => { throw new Error('offline'); } },
    env: {}
  });
  assert.equal(response.status, 302);
  assert.match(response.headers.get('location'), /^https:\/\/uriosh\.com\/img\/personal-desktop\/today-scene/);
});

test('redirects to the original when the final fetch is non-OK, throws, or returns non-image content', async () => {
  const { onRequestGet } = await route;
  const finalResponses = [
    async () => new Response('missing', { status: 502, headers: { 'content-type': 'text/plain' } }),
    async () => { throw new Error('connection reset'); },
    async () => new Response('<html>challenge</html>', { headers: { 'content-type': 'text/html' } }),
    async () => new Response('{}', { headers: { 'content-type': 'application/json' } }),
    async () => new Response('wrong image type', { headers: { 'content-type': 'image/png' } })
  ];

  for (const finalResponse of finalResponses) {
    let sequence = 0;
    const fetcher = async (...args) => {
      sequence += 1;
      if (sequence === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
      if (sequence === 2) return Response.json(remoteInfo());
      return finalResponse(...args);
    };
    const response = await onRequestGet({
      request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-12'),
      data: { fetch: fetcher }
    });
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), 'https://upload.wikimedia.org/lake.jpg');
  }
});

test('aborts and redirects when the final original-image fetch exceeds the timeout', async () => {
  const { onRequestGet } = await route;
  let sequence = 0;
  let aborted = false;
  const fetcher = async (_url, options = {}) => {
    sequence += 1;
    if (sequence === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    if (sequence === 2) return Response.json(remoteInfo());
    options.signal?.addEventListener('abort', () => { aborted = true; }, { once: true });
    return new Promise(resolve => setTimeout(() => resolve(new Response('late', { headers: { 'content-type': 'image/jpeg' } })), 60));
  };
  const started = Date.now();
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-12'),
    data: { fetch: fetcher, timeoutMs: 10 }
  });

  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), 'https://upload.wikimedia.org/lake.jpg');
  assert.equal(aborted, true);
  assert.ok(Date.now() - started < 50, 'final image request was not bounded');
});

test('errors a streamed download when its successful image body stalls after headers', async () => {
  const { onRequestGet } = await route;
  let sequence = 0;
  let aborted = false;
  let cancelled = false;
  const encoder = new TextEncoder();
  const fetcher = async (_url, options = {}) => {
    sequence += 1;
    if (sequence === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    if (sequence === 2) return Response.json(remoteInfo());
    options.signal?.addEventListener('abort', () => { aborted = true; }, { once: true });
    return new Response(new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('partial-image'));
      },
      cancel() {
        cancelled = true;
      }
    }), { headers: { 'content-type': 'image/jpeg' } });
  };

  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene/download?date=2026-08-12'),
    data: { fetch: fetcher, timeoutMs: 15 }
  });
  const outcome = await Promise.race([
    response.text().then(() => 'completed', error => error),
    new Promise(resolve => setTimeout(() => resolve('unsettled'), 120))
  ]);

  assert.equal(response.status, 200);
  assert.equal(outcome instanceof Error, true);
  assert.match(outcome.message, /upstream_timeout/);
  assert.equal(aborted, true);
  assert.equal(cancelled, true);
});
