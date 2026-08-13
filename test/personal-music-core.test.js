'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const core = require('../source/js/personal-music-core');

function contractualSources() {
  return [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://y.qq.com/n/ryqq/playlist/4641294751' },
    { id: 'playable', label: '可播放精选', kind: 'history' },
    { id: 'ambient', label: '轻音乐', kind: 'direct', tracks: [{ id: 'allowed', title: 'Allowed', artist: 'Artist', url: 'https://media.example/a.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', sourceUrl: 'https://example.com/a', licenseName: 'CC BY 4.0' }] }
  ];
}

test('normalizes three music sources without accepting unlicensed direct audio', () => {
  const sources = core.normalizeMusicSources({ sources: contractualSources().map(source => source.id === 'ambient' ? {
    ...source,
    tracks: [
      ...source.tracks,
      { title: 'Rejected', artist: 'Artist', url: 'https://media.example/b.mp3', cover: 'https://media.example/b.jpg' }
    ]
  } : source) });

  assert.deepEqual(sources.map(source => source.id), ['qq', 'playable', 'ambient']);
  assert.equal(sources[2].tracks.length, 1);
});

test('normalizes contractual sources in stable order when input is reordered', () => {
  const [qq, playable, ambient] = contractualSources();
  const sources = core.normalizeMusicSources({ sources: [ambient, qq, playable] });

  assert.deepEqual(sources.map(source => source.id), ['qq', 'playable', 'ambient']);
});

test('rejects a source set missing a contractual source', () => {
  assert.deepEqual(core.normalizeMusicSources({ sources: contractualSources().slice(0, 2) }), []);
});

test('rejects duplicate contractual source IDs or kinds', () => {
  const duplicateId = contractualSources();
  duplicateId[2] = { ...duplicateId[2], id: 'playable' };
  const duplicateKind = contractualSources();
  duplicateKind[2] = { ...duplicateKind[2], kind: 'history' };

  assert.deepEqual(core.normalizeMusicSources({ sources: duplicateId }), []);
  assert.deepEqual(core.normalizeMusicSources({ sources: duplicateKind }), []);
});

test('rejects a wrong contractual source ID or kind', () => {
  const wrongId = contractualSources();
  wrongId[1] = { ...wrongId[1], id: 'history' };
  const wrongKind = contractualSources();
  wrongKind[1] = { ...wrongKind[1], kind: 'direct' };

  assert.deepEqual(core.normalizeMusicSources({ sources: wrongId }), []);
  assert.deepEqual(core.normalizeMusicSources({ sources: wrongKind }), []);
});

test('rejects direct tracks with a malformed audio MIME type', () => {
  const sources = contractualSources();
  sources[2] = { ...sources[2], tracks: [{ ...sources[2].tracks[0], mime: 'audio/' }] };

  assert.deepEqual(core.normalizeMusicSources({ sources })[2].tracks, []);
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
