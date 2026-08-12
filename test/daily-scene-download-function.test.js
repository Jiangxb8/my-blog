'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const route = import('../functions/api/daily-scene/download.js');

let call = 0;
async function sequencedWikimediaAndImageFetcher() {
  call += 1;
  if (call === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
  if (call === 2) return Response.json({ query: { pages: [{ title: 'File:Lake.jpg', imageinfo: [{ width: 4000, height: 2500, thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg', url: 'https://upload.wikimedia.org/lake.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg', extmetadata: {} }] }] } });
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
  assert.equal(await response.text(), 'image-bytes');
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
