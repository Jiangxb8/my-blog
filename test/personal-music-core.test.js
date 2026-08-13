'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const core = require('../source/js/personal-music-core');

test('normalizes three music sources without accepting unlicensed direct audio', () => {
  const sources = core.normalizeMusicSources({ sources: [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://y.qq.com/n/ryqq/playlist/4641294751' },
    { id: 'playable', label: '可播放精选', kind: 'history' },
    { id: 'ambient', label: '轻音乐', kind: 'direct', tracks: [
      { id: 'allowed', title: 'Allowed', artist: 'Artist', url: 'https://media.example/a.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', sourceUrl: 'https://example.com/a', licenseName: 'CC BY 4.0' },
      { title: 'Rejected', artist: 'Artist', url: 'https://media.example/b.mp3', cover: 'https://media.example/b.jpg' }
    ] }
  ] });

  assert.deepEqual(sources.map(source => source.id), ['qq', 'playable', 'ambient']);
  assert.equal(sources[2].tracks.length, 1);
});

test('normalizes persisted player state against the available sources', () => {
  assert.deepEqual(core.normalizeMusicState({
    sourceId: 'ambient', trackIndex: 7, mode: 'shuffle', volume: 2,
    currentTime: -1, minimized: 1, closed: true, wantsPlayback: true
  }, { ambient: 2 }), {
    sourceId: 'ambient', trackIndex: 1, mode: 'shuffle', volume: 1,
    currentTime: 0, minimized: true, closed: true, wantsPlayback: true
  });
});

test('skips unavailable tracks for adjacent and repeat playback choices', () => {
  assert.equal(core.adjacentPlayableIndex(0, 4, 1, new Set([1, 2])), 3);
  assert.equal(core.nextPlaybackIndex({ trackIndex: 2, mode: 'repeat-one' }, 4, new Set([2]), 0.1), 3);
  assert.equal(core.nextPlaybackIndex({ trackIndex: 0, mode: 'shuffle' }, 4, new Set([1, 2]), 0.99), 3);
});
