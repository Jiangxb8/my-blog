'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const core = require('../source/js/personal-music-core');

function contractualSources() {
  return [
    { id: 'netease', label: '网易云热歌', kind: 'qq', playlistId: '3778678', shareUrl: 'https://music.163.com/playlist?id=3778678' },
    { id: 'netease-rising', label: '网易云飙升', kind: 'qq', playlistId: '19723756', shareUrl: 'https://music.163.com/playlist?id=19723756' },
    { id: 'ambient', label: '轻音乐', kind: 'direct', tracks: [{ id: 'allowed', title: 'Allowed', artist: 'Artist', url: 'https://media.example/a.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', sourceUrl: 'https://example.com/a', licenseName: 'CC BY 4.0' }] }
  ];
}

test('normalizes multiple netease sources without accepting unlicensed direct audio', () => {
  const sources = core.normalizeMusicSources({ sources: contractualSources().map(source => source.id === 'ambient' ? {
    ...source,
    tracks: [
      ...source.tracks,
      { title: 'Rejected', artist: 'Artist', url: 'https://media.example/b.mp3', cover: 'https://media.example/b.jpg' }
    ]
  } : source) });

  assert.deepEqual(sources.map(source => source.id), ['netease', 'netease-rising', 'ambient']);
  assert.equal(sources[2].tracks.length, 1);
});

test('preserves the configured source order', () => {
  const [netease, rising, ambient] = contractualSources();
  const sources = core.normalizeMusicSources({ sources: [ambient, netease, rising] });

  assert.deepEqual(sources.map(source => source.id), ['ambient', 'netease', 'netease-rising']);
});

test('rejects a source set without a direct fallback source', () => {
  assert.deepEqual(core.normalizeMusicSources({ sources: contractualSources().slice(0, 2) }), []);
});

test('rejects a source set without any remote playlist source', () => {
  assert.deepEqual(core.normalizeMusicSources({ sources: contractualSources().slice(2) }), []);
});

test('rejects duplicate source IDs or unsupported kinds', () => {
  const duplicateId = contractualSources();
  duplicateId[2] = { ...duplicateId[2], id: 'netease' };
  const wrongKind = contractualSources();
  wrongKind[2] = { ...wrongKind[2], kind: 'spotify' };

  assert.deepEqual(core.normalizeMusicSources({ sources: duplicateId }), []);
  assert.deepEqual(core.normalizeMusicSources({ sources: wrongKind }), []);
});

test('rejects direct tracks with a malformed audio MIME type', () => {
  const sources = contractualSources();
  sources[2] = { ...sources[2], tracks: [{ ...sources[2].tracks[0], mime: 'audio/' }] };

  assert.deepEqual(core.normalizeMusicSources({ sources }), []);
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

test('preserves the requested track index while a source has not loaded', () => {
  const state = core.normalizeMusicState({ sourceId: 'netease', trackIndex: 5, currentTime: 42 }, { netease: 0, ambient: 3 });
  assert.equal(state.trackIndex, 5);
  assert.equal(state.currentTime, 42);
});

test('skips unavailable tracks for adjacent and repeat playback choices', () => {
  assert.equal(core.adjacentPlayableIndex(0, 4, 1, new Set([1, 2])), 3);
  assert.equal(core.nextPlaybackIndex({ trackIndex: 2, mode: 'repeat-one' }, 4, new Set([2]), 0.1), 3);
  assert.equal(core.nextPlaybackIndex({ trackIndex: 0, mode: 'shuffle' }, 4, new Set([1, 2]), 0.99), 3);
});
