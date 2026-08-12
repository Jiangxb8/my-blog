'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const route = import('../functions/api/daily-scene.js');

test('rejects an invalid requested date without contacting Wikimedia', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene?date=2026-02-30'),
    data: { fetch: () => { throw new Error('must not fetch'); } }
  });
  assert.equal(response.status, 400);
  assert.equal(response.headers.get('cache-control'), 'no-store');
});

test('returns a dated scene contract with public daily caching', async () => {
  const { onRequestGet } = await route;
  let call = 0;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/daily-scene?date=2026-08-12'),
    data: { fetch: async () => ++call === 1
      ? Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } })
      : Response.json({ query: { pages: [{ title: 'File:Lake.jpg', imageinfo: [{ width: 4000, height: 2500, thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg', url: 'https://upload.wikimedia.org/lake.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg', extmetadata: {} }] }] } }) }
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400');
  assert.equal((await response.json()).date, '2026-08-12');
});
