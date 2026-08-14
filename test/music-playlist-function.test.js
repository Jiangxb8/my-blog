'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const route = import('../functions/api/music/playlist.js');

function context(query, fetcher, timeoutMs = 50) {
  return {
    request: new Request(`https://uriosh.com/api/music/playlist${query}`),
    data: { fetch: fetcher || (() => { throw new Error('must not fetch'); }), timeoutMs }
  };
}

function stalledJsonFetch() {
  return async () => ({ ok: true, json: () => new Promise(() => {}) });
}

test('rejects unsupported sources and bounds a stalled playlist body', async () => {
  const { onRequestGet } = await route;
  const unsupported = await onRequestGet(context('?source=ambient&id=1'));
  const timedOut = await onRequestGet(context('?source=qq&id=4641294751', stalledJsonFetch(), 15));

  assert.equal(unsupported.status, 400);
  assert.equal(timedOut.status, 504);
  assert.equal(timedOut.headers.get('cache-control'), 'no-store');
  assert.equal(timedOut.headers.get('x-content-type-options'), 'nosniff');
});

test('classifies a deadline-triggered fetch abort as a timeout', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet(context('?source=qq&id=4641294751', (_url, options) => new Promise((_resolve, reject) => {
    options.signal.addEventListener('abort', () => {
      const error = new Error('aborted');
      error.name = 'AbortError';
      reject(error);
    }, { once: true });
  }), 15));

  assert.equal(response.status, 504);
});

test('returns the source-aware track contract and removes unsafe media URLs', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet(context('?source=qq&id=4641294751', async (url, options) => {
    assert.match(String(url), /server=tencent&type=playlist&id=4641294751/);
    assert.equal(options.signal.aborted, false);
    return new Response(JSON.stringify([
      { id: '003', name: '晴天', artist: '周杰伦', url: 'https://music.example/song.mp3', pic: 'https://music.example/cover.jpg' },
      { id: '004', name: '不安全', artist: '某人', url: 'http://music.example/song.mp3', pic: 'https://music.example/cover.jpg' }
    ]), { status: 200, headers: { 'content-type': 'application/json' } });
  }));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=300');
  assert.deepEqual(await response.json(), {
    sourceId: 'qq',
    tracks: [{
      id: '003',
      title: '晴天',
      artist: '周杰伦',
      url: 'https://music.example/song.mp3',
      cover: 'https://music.example/cover.jpg',
      mime: '',
      sourceUrl: '',
      licenseName: ''
    }]
  });
});

test('falls back to the secondary playlist upstream when the primary fails', async () => {
  const { onRequestGet } = await route;
  const requests = [];
  const response = await onRequestGet(context('?source=netease-rising&id=19723756', async (url) => {
    requests.push(String(url));
    if (requests.length === 1) return new Response('upstream unavailable', { status: 503 });
    return new Response(JSON.stringify([
      { id: 'fallback-1', name: '海屿你', artist: '马也_Crabbit', url: 'https://music.example/fallback.mp3' }
    ]), { status: 200, headers: { 'content-type': 'application/json' } });
  }));

  assert.equal(response.status, 200);
  assert.equal(requests.length, 2);
  assert.match(requests[0], /^https:\/\/api\.i-meto\.com\/meting\/api\?/);
  assert.match(requests[1], /^https:\/\/api\.injahow\.cn\/meting\/?\?/);
  assert.deepEqual((await response.json()).tracks.map((track) => track.id), ['fallback-1']);
});

test('reports malformed and empty upstream data as a non-cacheable gateway failure', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet(context('?source=qq&id=4641294751', async () => (
    new Response('{bad json', { status: 200 })
  )));

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { sourceId: 'qq', tracks: [] });
  assert.equal(response.headers.get('cache-control'), 'no-store');
});
