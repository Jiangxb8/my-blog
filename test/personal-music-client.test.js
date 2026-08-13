'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const core = require('../source/js/personal-music-core');
const client = require('../source/js/personal-music');

class FakeClassList {
  constructor() { this.values = new Set(); }
  toggle(name, force) {
    if (force === undefined ? !this.values.has(name) : force) this.values.add(name);
    else this.values.delete(name);
  }
  contains(name) { return this.values.has(name); }
}

class FakeNode {
  constructor() {
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.src = '';
    this.dataset = {};
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.listeners = new Map();
  }
  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
  }
  removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
  dispatch(type, extra = {}) {
    const event = { type, target: this, ...extra };
    for (const listener of this.listeners.get(type) || []) listener(event);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) || null; }
  removeAttribute(name) { this.attributes.delete(name); }
  querySelector(selector) { return this.queries?.get(selector) || null; }
  querySelectorAll(selector) { return this.queryLists?.get(selector) || []; }
  closest(selector) {
    if (selector === '[data-music-action]' && this.dataset.musicAction) return this;
    if (selector === '[data-music-source]' && this.dataset.musicSource) return this;
    return null;
  }
}

class FakeAudio extends FakeNode {
  constructor(canPlayType) {
    super();
    this.currentTime = 0;
    this.duration = 120;
    this.volume = 1;
    this.muted = false;
    this.paused = true;
    this.ended = false;
    this._canPlayType = canPlayType || (() => 'probably');
  }
  canPlayType(mime) { return this._canPlayType(mime); }
  async play() { this.paused = false; this.dispatch('play'); }
  pause() { this.paused = true; this.dispatch('pause'); }
}

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

function musicHarness(options = {}) {
  const trackCount = options.trackCount || 3;
  const directTracks = Array.from({ length: trackCount }, (_value, index) => ({
    id: `ambient-${index}`,
    title: `轻音乐 ${index + 1}`,
    artist: 'Commons artist',
    url: `https://upload.wikimedia.org/track-${index}.ogg`,
    cover: '/img/personal-desktop/music-live.jpg',
    mime: 'audio/ogg',
    sourceUrl: `https://commons.wikimedia.org/wiki/File:Track_${index}.ogg`,
    licenseName: 'CC BY 4.0'
  }));
  const sources = [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://y.qq.com/', tracks: [] },
    { id: 'playable', label: '可播放精选', kind: 'history', playlistId: '', shareUrl: '', tracks: [] },
    { id: 'ambient', label: '轻音乐', kind: 'direct', playlistId: '', shareUrl: '', tracks: directTracks }
  ];
  const audio = new FakeAudio(options.canPlayType);
  const dock = new FakeNode();
  dock.dataset.musicSources = JSON.stringify(sources);
  const status = new FakeNode();
  const queueStatus = new FakeNode();
  const titles = [new FakeNode(), new FakeNode()];
  const artists = [new FakeNode(), new FakeNode()];
  const covers = [new FakeNode()];
  const sourceButtons = sources.map(source => {
    const button = new FakeNode();
    button.dataset.musicSource = source.id;
    return button;
  });
  const actionButtons = ['toggle', 'previous', 'next', 'mode', 'mute', 'minimize', 'close', 'restore'].map(action => {
    const button = new FakeNode();
    button.dataset.musicAction = action;
    return button;
  });
  dock.queries = new Map([
    ['[data-music-audio]', audio],
    ['[data-music-status]', status],
    ['[data-music-queue-status]', queueStatus]
  ]);
  dock.queryLists = new Map([
    ['[data-music-source]', sourceButtons],
    ['[data-music-action]', actionButtons]
  ]);
  const document = new FakeNode();
  document.queries = new Map([['[data-music-dock]', dock]]);
  document.queryLists = new Map([
    ['[data-music-title]', titles],
    ['[data-music-artist]', artists],
    ['[data-music-cover]', covers],
    ['[data-music-action]', actionButtons]
  ]);
  const storage = options.storage || createStorage();
  const window = {
    document,
    localStorage: storage,
    PersonalMusicCore: core,
    fetch: options.fetch || (async () => new Response(JSON.stringify({ sourceId: 'qq', tracks: [] }), { status: 502 }))
  };
  return { window, storage, audio, dock, status, queueStatus, titles, artists, covers, sourceButtons, actionButtons, unavailable: new Set() };
}

test('persists source track volume mode progress and user playback intent', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  controller.init();
  await controller.selectSource('ambient');
  controller.selectTrack(2);
  harness.audio.currentTime = 38;
  harness.audio.volume = 0.4;
  harness.audio.dispatch('volumechange');
  harness.audio.dispatch('timeupdate');
  await controller.play();

  assert.deepEqual(JSON.parse(harness.storage.getItem('uriosh-music-state-v1')), {
    sourceId: 'ambient', trackIndex: 2, mode: 'order', volume: 0.4,
    currentTime: 38, minimized: false, closed: false, wantsPlayback: true
  });
});

test('restores saved state and defers seeking until metadata is loaded', async () => {
  const saved = JSON.stringify({ sourceId: 'ambient', trackIndex: 1, mode: 'shuffle', volume: 0.35, currentTime: 27, minimized: true, closed: false, wantsPlayback: true });
  const harness = musicHarness({ storage: createStorage({ 'uriosh-music-state-v1': saved }) });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();

  assert.equal(harness.audio.currentTime, 0);
  assert.equal(harness.audio.volume, 0.35);
  assert.equal(harness.audio.paused, true);
  assert.equal(harness.dock.classList.contains('is-minimized'), true);
  harness.audio.dispatch('loadedmetadata');
  assert.equal(harness.audio.currentTime, 27);
  assert.deepEqual(controller.snapshot(), core.normalizeMusicState(JSON.parse(saved), { qq: 0, playable: 0, ambient: 3 }));
});

test('marks failed tracks and stops after every queue entry fails once', async () => {
  const harness = musicHarness({ trackCount: 3 });
  const controller = client.createMusicController(harness.window, { unavailable: harness.unavailable });
  await controller.init();
  await controller.selectSource('ambient');
  await controller.play();
  for (let index = 0; index < 3; index += 1) harness.audio.dispatch('error');

  assert.equal(harness.status.textContent, '当前歌单没有可播放曲目，请切换歌单');
  assert.equal(harness.unavailable.size, 3);
  assert.equal(controller.snapshot().wantsPlayback, false);
});

test('skips a direct track when the browser cannot play its declared MIME', async () => {
  const harness = musicHarness({ trackCount: 1, canPlayType: mime => mime === 'audio/ogg' ? '' : 'probably' });
  const controller = client.createMusicController(harness.window, { unavailable: harness.unavailable });
  await controller.init();
  await controller.selectSource('ambient');

  assert.equal(harness.audio.src, '');
  assert.match(harness.status.textContent, /当前浏览器不支持/);
  assert.equal(harness.unavailable.size, 1);
  assert.equal(harness.titles[0].textContent, '轻音乐 1');
});

test('records only successfully started track ids in playable history', async () => {
  const harness = musicHarness({ trackCount: 1 });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  await controller.selectSource('ambient');
  await controller.play();

  assert.deepEqual(JSON.parse(harness.storage.getItem('uriosh-playable-track-ids-v1')), ['ambient-0']);
});

test('delegates mode mute minimize close and restore actions to the shared dock', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  const action = name => harness.actionButtons.find(button => button.dataset.musicAction === name);
  harness.audio.volume = 0.4;
  harness.audio.dispatch('volumechange');

  harness.window.document.dispatch('click', { target: action('mode') });
  harness.window.document.dispatch('click', { target: action('mute') });
  assert.equal(controller.snapshot().mode, 'shuffle');
  assert.equal(harness.audio.muted, true);

  harness.window.document.dispatch('click', { target: action('mute') });
  harness.window.document.dispatch('click', { target: action('minimize') });
  harness.window.document.dispatch('click', { target: action('close') });
  assert.equal(harness.audio.muted, false);
  assert.equal(harness.audio.volume, 0.4);
  assert.equal(harness.dock.classList.contains('is-minimized'), true);
  assert.equal(harness.dock.classList.contains('is-closed'), true);

  harness.window.document.dispatch('click', { target: action('restore') });
  assert.equal(harness.dock.classList.contains('is-closed'), false);
});
