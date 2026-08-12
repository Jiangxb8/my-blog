'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const statsRoute = require('../functions/api/site-stats');
const likeRoute = require('../functions/api/site-stats/like');

function memoryKv(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    get: async key => values.has(key) ? values.get(key) : null,
    put: async (key, value) => { values.set(key, String(value)); },
    values
  };
}

test('site stats increments one anonymous visitor only once', async () => {
  const kv = memoryKv();
  const first = await statsRoute.onRequestGet({
    env: { SITE_STATS: kv },
    request: new Request('https://uriosh.com/api/site-stats')
  });
  const visitorCookie = first.headers.get('set-cookie').split(';')[0];
  const second = await statsRoute.onRequestGet({
    env: { SITE_STATS: kv },
    request: new Request('https://uriosh.com/api/site-stats', { headers: { cookie: visitorCookie } })
  });

  assert.deepEqual(await first.json(), { views: 1, likes: 0, liked: false, mode: 'cloud' });
  assert.deepEqual(await second.json(), { views: 1, likes: 0, liked: false, mode: 'cloud' });
});

test('like route toggles the current anonymous visitor without going negative', async () => {
  const kv = memoryKv({ views: '4', likes: '0' });
  const request = new Request('https://uriosh.com/api/site-stats/like', { method: 'POST' });
  const liked = await likeRoute.onRequestPost({ env: { SITE_STATS: kv }, request });
  const visitorCookie = liked.headers.get('set-cookie').split(';')[0];
  const unliked = await likeRoute.onRequestPost({
    env: { SITE_STATS: kv },
    request: new Request('https://uriosh.com/api/site-stats/like', { method: 'POST', headers: { cookie: visitorCookie } })
  });

  assert.deepEqual(await liked.json(), { views: 4, likes: 1, liked: true, mode: 'cloud' });
  assert.deepEqual(await unliked.json(), { views: 4, likes: 0, liked: false, mode: 'cloud' });
});

