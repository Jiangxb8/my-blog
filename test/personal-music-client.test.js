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
  constructor(tagName = 'div') {
    this.tagName = tagName.toUpperCase();
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.src = '';
    this.dataset = {};
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.listeners = new Map();
    this.children = [];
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
  removeAttribute(name) {
    this.attributes.delete(name);
    if (name === 'src') this.src = '';
  }
  querySelector(selector) { return this.queries?.get(selector) || null; }
  querySelectorAll(selector) { return this.queryLists?.get(selector) || []; }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  closest(selector) {
    if (selector === '[data-music-action]' && this.dataset.musicAction) return this;
    if (selector === '[data-music-source]' && this.dataset.musicSource) return this;
    if (selector === '[data-music-track-index]' && this.dataset.musicTrackIndex !== undefined) return this;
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
    this.loadCount = 0;
  }
  canPlayType(mime) { return this._canPlayType(mime); }
  async play() { this.paused = false; this.dispatch('play'); }
  pause() { this.paused = true; this.dispatch('pause'); }
  load() { this.loadCount += 1; }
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
    { id: 'netease', label: '网易云热歌', kind: 'qq', playlistId: '3778678', shareUrl: 'https://music.163.com/', tracks: [] },
    { id: 'playable', label: '可播放精选', kind: 'history', playlistId: '', shareUrl: '', tracks: [] },
    { id: 'ambient', label: '轻音乐', kind: 'direct', playlistId: '', shareUrl: '', tracks: directTracks }
  ];
  const audio = new FakeAudio(options.canPlayType);
  const dock = new FakeNode();
  dock.dataset.musicSources = JSON.stringify(sources);
  const status = new FakeNode();
  const queueStatus = new FakeNode();
  const queueList = new FakeNode('ul');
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
    ['[data-music-queue-status]', queueStatus],
    ['[data-music-queue]', new FakeNode()],
    ['[data-music-queue] ul', queueList]
  ]);
  dock.queryLists = new Map([
    ['[data-music-source]', sourceButtons],
    ['[data-music-action]', actionButtons]
  ]);
  const document = new FakeNode();
  document.createElement = tagName => new FakeNode(tagName);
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
    fetch: options.fetch || (async () => new Response(JSON.stringify({ sourceId: 'netease', tracks: [] }), { status: 502 }))
  };
  return { window, storage, audio, dock, status, queueStatus, queueList, titles, artists, covers, sourceButtons, actionButtons, unavailable: new Set() };
}

function qqTrack(id = 'qq-1') {
  return {
    id,
    title: 'QQ 测试曲目',
    artist: '测试歌手',
    url: `https://music.example/${id}.mp3`,
    cover: 'https://music.example/cover.jpg',
    mime: '',
    sourceUrl: '',
    licenseName: ''
  };
}

function remoteResponse(url, track = qqTrack()) {
  const sourceId = new URL(url, 'https://blog.test').searchParams.get('source') || 'netease';
  return new Response(JSON.stringify({ sourceId, tracks: [track] }), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  });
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

test('clicking a queue row switches to that track and starts playback', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  await controller.selectSource('ambient');
  assert.equal(harness.audio.paused, true);

  const row = new FakeNode('li');
  row.dataset.musicTrackIndex = '1';
  harness.window.document.dispatch('click', { target: row });
  await Promise.resolve();

  assert.equal(controller.snapshot().trackIndex, 1);
  assert.equal(harness.audio.paused, false);
});

test('restores saved state and defers seeking until metadata is loaded', async () => {
  const saved = JSON.stringify({ sourceId: 'ambient', trackIndex: 1, mode: 'shuffle', volume: 0.35, currentTime: 27, minimized: true, closed: false, wantsPlayback: true });
  const harness = musicHarness({ storage: createStorage({ 'uriosh-music-state-v1': saved }) });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();

  assert.equal(harness.audio.currentTime, 0);
  assert.equal(harness.audio.volume, 0.35);
  assert.equal(harness.audio.paused, false);
  assert.equal(harness.dock.classList.contains('is-minimized'), true);
  harness.audio.dispatch('loadedmetadata');
  assert.equal(harness.audio.currentTime, 27);
  assert.deepEqual(controller.snapshot(), core.normalizeMusicState(JSON.parse(saved), { netease: 0, playable: 0, ambient: 3 }));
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

test('records only successfully started normalized tracks in playable history', async () => {
  const harness = musicHarness({ trackCount: 1 });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  await controller.selectSource('ambient');
  await controller.play();

  assert.deepEqual(JSON.parse(harness.storage.getItem('uriosh-playable-track-ids-v1')), [{
    version: 1,
    track: {
      id: 'ambient-0', title: '轻音乐 1', artist: 'Commons artist',
      url: 'https://upload.wikimedia.org/track-0.ogg', cover: '/img/personal-desktop/music-live.jpg',
      mime: 'audio/ogg', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Track_0.ogg', licenseName: 'CC BY 4.0'
    }
  }]);
});

test('source switching while playing pauses and persists cleared playback intent', async () => {
  const harness = musicHarness({ fetch: async url => remoteResponse(url) });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  await controller.selectSource('ambient');
  await controller.play();

  await controller.selectSource('netease');

  assert.equal(harness.audio.paused, true);
  assert.equal(controller.snapshot().wantsPlayback, false);
  assert.equal(JSON.parse(harness.storage.getItem('uriosh-music-state-v1')).wantsPlayback, false);
  assert.equal(harness.status.textContent, '点击播放');
});

test('failed QQ switch clears ambient media and queue before the request settles', async () => {
  let rejectFetch;
  const pendingFetch = new Promise((_resolve, reject) => { rejectFetch = reject; });
  const storage = createStorage({
    'uriosh-music-state-v1': JSON.stringify({ sourceId: 'ambient' })
  });
  const harness = musicHarness({ storage, fetch: async () => pendingFetch });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  await controller.play();
  assert.equal(harness.queueList.children.length, 3);

  const switching = controller.selectSource('netease');

  assert.equal(harness.audio.paused, true);
  assert.equal(harness.audio.src, '');
  assert.equal(harness.queueList.children.length, 0);
  assert.equal(controller.snapshot().sourceId, 'netease');
  assert.equal(controller.snapshot().wantsPlayback, false);
  assert.equal(JSON.parse(harness.storage.getItem('uriosh-music-state-v1')).wantsPlayback, false);
  assert.equal(harness.status.textContent, '歌单加载中');

  rejectFetch(new Error('QQ unavailable'));
  assert.equal(await switching, false);
  assert.equal(harness.audio.src, '');
  assert.equal(harness.queueList.children.length, 0);
  assert.equal(harness.status.textContent, '歌单暂时无法加载，请稍后重试');
});

test('explicit play retries a failed initial QQ load with truthful playing intent', async () => {
  let fetches = 0;
  const harness = musicHarness({ fetch: async url => {
    fetches += 1;
    if (fetches === 1) throw new Error('initial QQ failure');
    return remoteResponse(url);
  } });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  assert.equal(await controller.init(), true);
  assert.equal(harness.audio.src, '');

  assert.equal(await controller.play(), true);

  assert.equal(fetches, 2);
  assert.equal(harness.audio.paused, false);
  assert.equal(harness.audio.src, 'https://music.example/qq-1.mp3');
  assert.equal(controller.snapshot().wantsPlayback, true);
  assert.equal(JSON.parse(harness.storage.getItem('uriosh-music-state-v1')).wantsPlayback, true);
  assert.equal(harness.status.textContent, '正在播放');
});

test('renders the selected QQ queue and marks its failed row unavailable', async () => {
  const track = qqTrack();
  const harness = musicHarness({ fetch: async url => remoteResponse(url, track) });
  const controller = client.createMusicController(harness.window);
  await controller.init();
  await controller.selectSource('netease');

  assert.equal(harness.queueList.children.length, 1);
  const row = harness.queueList.children[0];
  assert.equal(row.dataset.musicTrackId, track.id);
  assert.equal(row.children[0].children[0].textContent, track.title);
  assert.doesNotMatch(JSON.stringify(harness.queueList.children), /轻音乐/);

  await controller.play();
  harness.audio.dispatch('error');
  assert.equal(row.classList.contains('is-unavailable'), true);
});

test('restores a QQ-backed playable history without fetching QQ first', async () => {
  const storage = createStorage();
  const first = musicHarness({ storage, fetch: async url => remoteResponse(url) });
  const firstController = client.createMusicController(first.window, { storage });
  await firstController.init();
  await firstController.play();
  await firstController.selectSource('playable');

  let fetches = 0;
  const second = musicHarness({ storage, fetch: async () => { fetches += 1; throw new Error('must not fetch QQ'); } });
  const secondController = client.createMusicController(second.window, { storage });
  await secondController.init();

  assert.equal(fetches, 0);
  assert.equal(secondController.snapshot().sourceId, 'playable');
  assert.equal(second.audio.src, 'https://music.example/qq-1.mp3');
  assert.equal(second.queueList.children[0].dataset.musicTrackId, 'qq-1');
  await secondController.play();
  second.audio.dispatch('error');
  assert.equal(second.queueList.children[0].classList.contains('is-unavailable'), true);
});

test('persists a replayable QQ history track when optional metadata is empty', async () => {
  const track = { ...qqTrack(), cover: '' };
  const storage = createStorage();
  const harness = musicHarness({ storage, fetch: async url => remoteResponse(url, track) });
  const controller = client.createMusicController(harness.window, { storage });
  await controller.init();
  await controller.play();

  const stored = JSON.parse(storage.getItem('uriosh-playable-track-ids-v1'));
  assert.equal(stored[0].track.id, track.id);
  assert.equal(stored[0].track.cover, '');
});

test('destroy stops active playback and releases the audio resource', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window);
  await controller.init();
  await controller.selectSource('ambient');
  await controller.play();
  const loadsBeforeDestroy = harness.audio.loadCount;

  controller.destroy();

  assert.equal(harness.audio.paused, true);
  assert.equal(harness.audio.src, '');
  assert.equal(harness.audio.loadCount, loadsBeforeDestroy + 1);
});

test('destroy is terminal even before initialization', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window);

  controller.destroy();

  assert.equal(await controller.init(), false);
  assert.equal(await controller.play(), false);
  assert.equal(harness.audio.src, '');
  assert.equal(harness.window.document.listeners.get('click')?.size || 0, 0);
  assert.equal(harness.audio.listeners.get('error')?.size || 0, 0);
});

test('destroy aborts pending QQ initialization and prevents late mutation', async () => {
  let resolveFetch;
  let signal;
  const pendingFetch = new Promise(resolve => { resolveFetch = resolve; });
  const harness = musicHarness({ fetch: (_url, options) => {
    signal = options.signal;
    return pendingFetch;
  } });
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  const initialization = controller.init();
  controller.destroy();
  const statusAfterDestroy = harness.status.textContent;
  const storageAfterDestroy = harness.storage.getItem('uriosh-music-state-v1');

  resolveFetch(remoteResponse('/api/music/playlist?source=netease&id=3778678'));
  assert.equal(await initialization, false);
  assert.equal(signal.aborted, true);
  assert.equal(harness.audio.src, '');
  assert.equal(harness.status.textContent, statusAfterDestroy);
  assert.equal(harness.storage.getItem('uriosh-music-state-v1'), storageAfterDestroy);
});

test('ignores legacy id-only playable history that cannot be safely replayed', async () => {
  const storage = createStorage({
    'uriosh-music-state-v1': JSON.stringify({ sourceId: 'playable' }),
    'uriosh-playable-track-ids-v1': JSON.stringify(['ambient-0'])
  });
  const harness = musicHarness({ storage });
  const controller = client.createMusicController(harness.window, { storage });

  await controller.init();

  assert.equal(harness.audio.src, '');
  assert.equal(harness.queueList.children.length, 0);
  assert.equal(harness.status.textContent, '当前歌单暂无可播放曲目');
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
  assert.equal(harness.dock.classList.contains('is-minimized'), false);
  assert.equal(harness.dock.classList.contains('is-closed'), false);
});

test('direct minimize then restore expands the shared dock', async () => {
  const harness = musicHarness();
  const controller = client.createMusicController(harness.window, { storage: harness.storage });
  await controller.init();
  const action = name => harness.actionButtons.find(button => button.dataset.musicAction === name);

  harness.window.document.dispatch('click', { target: action('minimize') });
  assert.equal(harness.dock.classList.contains('is-minimized'), true);

  harness.window.document.dispatch('click', { target: action('restore') });
  assert.equal(harness.dock.classList.contains('is-minimized'), false);
  assert.equal(harness.dock.classList.contains('is-closed'), false);
});
