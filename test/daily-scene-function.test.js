'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const route = import('../functions/api/daily-scene.js');

function imageInfo(title = 'Lake') {
  return { query: { pages: [{
    title: `File:${title}.jpg`,
    imageinfo: [{
      width: 4000,
      height: 2500,
      thumburl: `https://upload.wikimedia.org/thumb/${title.toLowerCase()}.jpg`,
      url: `https://upload.wikimedia.org/${title.toLowerCase()}.jpg`,
      descriptionurl: `https://commons.wikimedia.org/wiki/File:${title}.jpg`,
      mime: 'image/jpeg',
      mediatype: 'BITMAP',
      metadata: [],
      extmetadata: {}
    }]
  }] } };
}

function memoryCache() {
  const entries = new Map();
  const key = request => typeof request === 'string' ? request : request.url;
  return {
    keys: entries,
    async match(request) { return entries.get(key(request))?.clone(); },
    async put(request, response) { entries.set(key(request), response.clone()); }
  };
}

test('rejects an invalid requested date without contacting Wikimedia', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene?date=2026-02-30'),
    data: { fetch: () => { throw new Error('must not fetch'); } }
  });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('stores and reuses one edge-cached scene contract for the same validated date', async () => {
  const { onRequestGet } = await route;
  let call = 0;
  const cache = memoryCache();
  const deferred = [];
  const fetcher = async () => ++call % 2 === 1
    ? Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } })
    : Response.json(imageInfo('Lake'));
  const context = url => ({
    request: new Request(url),
    data: { fetch: fetcher, cache },
    waitUntil(promise) { deferred.push(promise); }
  });

  const first = await onRequestGet(context('https://uriosh.com/api/daily-scene?noise=1&date=2026-08-12'));
  assert.equal(first.status, 200);
  assert.equal(first.headers.get('cache-control'), 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
  assert.equal(first.headers.get('x-content-type-options'), 'nosniff');
  assert.equal((await first.json()).title, 'Lake');
  assert.equal(deferred.length, 1);
  await Promise.all(deferred);

  const second = await onRequestGet(context('https://uriosh.com/api/daily-scene?date=2026-08-12'));
  assert.equal((await second.json()).title, 'Lake');
  assert.equal(call, 2);
  assert.deepEqual([...cache.keys.keys()], ['https://uriosh.com/api/daily-scene?date=2026-08-12']);
});

test('uses a different cache entry and upstream contract for the next date', async () => {
  const { onRequestGet } = await route;
  const cache = memoryCache();
  const deferred = [];
  let call = 0;
  const fetcher = async () => {
    call += 1;
    if (call === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    if (call === 2) return Response.json(imageInfo('Lake'));
    if (call === 3) return Response.json({ query: { pages: [{ images: [{ title: 'File:Forest.jpg' }] }] } });
    return Response.json(imageInfo('Forest'));
  };
  const request = date => onRequestGet({
    request: new Request(`https://uriosh.com/api/daily-scene?date=${date}`),
    data: { fetch: fetcher, cache },
    waitUntil(promise) { deferred.push(promise); }
  });

  const first = await request('2026-08-12');
  await Promise.all(deferred.splice(0));
  const next = await request('2026-08-13');
  await Promise.all(deferred);

  assert.equal((await first.json()).title, 'Lake');
  assert.equal((await next.json()).title, 'Forest');
  assert.equal(call, 4);
});
