'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const route = import('../functions/api/music/playlist.js');

test('music playlist endpoint rejects non-numeric playlist ids', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/music/playlist?id=not-safe'),
    data: { fetch: () => { throw new Error('must not fetch'); } }
  });

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), []);
});

test('music playlist endpoint returns only complete https tracks', async () => {
  const { onRequestGet } = await route;
  const response = await onRequestGet({
    request: new Request('https://uriosh.com/api/music/playlist?id=4641294751'),
    data: {
      fetch: async url => {
        assert.match(String(url), /server=tencent&type=playlist&id=4641294751/);
        return new Response(JSON.stringify([
          { name: '晴天', artist: '周杰伦', url: 'https://music.example/song.mp3', pic: 'https://music.example/cover.jpg' },
          { name: '缺少音源', artist: '某人', url: '', pic: 'https://music.example/cover.jpg' }
        ]), { status: 200, headers: { 'content-type': 'application/json' } });
      }
    }
  });

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public, max-age=300');
  assert.deepEqual(await response.json(), [{
    title: '晴天',
    artist: '周杰伦',
    url: 'https://music.example/song.mp3',
    cover: 'https://music.example/cover.jpg'
  }]);
});
