'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../source/js/personal-desktop-core');

const script = fs.readFileSync(require.resolve('../source/js/personal-desktop'), 'utf8');
const DATE_KEYS = ['2026-08-13', '2026-08-12', '2026-08-11', '2026-08-10', '2026-08-09'];

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

function element(initial = {}) {
  const listeners = new Map();
  const attributes = new Map();
  return {
    textContent: initial.textContent || '',
    src: initial.src || '',
    alt: initial.alt || '',
    href: initial.href || '',
    hidden: Boolean(initial.hidden),
    disabled: Boolean(initial.disabled),
    dataset: { ...(initial.dataset || {}) },
    classList: { toggle() {}, contains() { return false; }, add() {}, remove() {} },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    getAttribute(name) { return attributes.get(name) ?? null; },
    removeAttribute(name) {
      attributes.delete(name);
      if (name === 'data-scene-source') delete this.dataset.sceneSource;
    },
    addEventListener(type, listener) { listeners.set(type, listener); },
    async click() { return listeners.get('click')?.({ target: this }); },
    querySelector() { return null; },
    attributes
  };
}

function payload(date) {
  return {
    date,
    title: `Scene ${date}`,
    description: `Description ${date}`,
    artist: `Artist ${date}`,
    licenseName: 'CC BY 4.0',
    licenseUrl: 'https://commons.wikimedia.org/license',
    sourcePage: `https://commons.wikimedia.org/wiki/${date}`,
    previewUrl: `https://upload.wikimedia.org/${date}.jpg`,
    originalUrl: `https://upload.wikimedia.org/original-${date}.jpg`,
    width: 1600,
    height: 1000,
    isFallback: false
  };
}

async function homeHarness(options = {}) {
  const elements = {
    '[data-scene-image]': element({ src: '/img/personal-desktop/today-scene.webp', alt: 'Local scene' }),
    '.scene-frame': element(),
    '[data-scene-image-link]': element({ href: '/scene/' }),
    '[data-scene-download]': element({ href: '/api/daily-scene/download' }),
    '[data-scene-date]': element({ textContent: '08.13' }),
    '[data-scene-position]': element({ textContent: '1 / 5' }),
    '[data-scene-status]': element({ hidden: true }),
    '[data-scene-action="previous"]': element(),
    '[data-scene-action="next"]': element({ disabled: true })
  };
  const requests = [];
  const decodeByUrl = options.decodeByUrl || new Map();
  const sceneData = { scenes: [{ src: '/img/personal-desktop/today-scene.webp', alt: 'Local scene' }], articlePaths: [] };
  const documentElement = element();
  documentElement.hasAttribute = name => name === 'data-personal-desktop';
  const document = {
    documentElement,
    getElementById(id) { return id === 'personal-desktop-data' ? { textContent: JSON.stringify(sceneData) } : null; },
    querySelector(selector) { return elements[selector] || null; },
    querySelectorAll() { return []; },
    addEventListener() {},
    createElement() { return element(); }
  };
  const fetcher = async url => {
    requests.push(url);
    const date = new URL(url, 'https://uriosh.com').searchParams.get('date');
    if (options.fetchRejects?.includes(date)) throw new Error('offline');
    return Response.json(payload(date));
  };
  class Image {
    set src(value) { this.currentSrc = value; }
    decode() { return decodeByUrl.get(this.currentSrc)?.promise || Promise.resolve(); }
  }
  const storage = { getItem() { return null; }, setItem() {} };
  const window = {
    PersonalDesktopCore: {
      ...core,
      recentDateKeys: () => DATE_KEYS
    },
    PersonalMusic: { init() {} },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { hostname: 'example.com', assign() {} },
    innerWidth: 1400
  };
  const context = {
    window,
    document,
    localStorage: storage,
    sessionStorage: storage,
    fetch: fetcher,
    Image,
    URL,
    URLSearchParams,
    Response,
    Intl,
    Date,
    Math,
    DOMParser: class {},
    setTimeout,
    clearTimeout
  };
  vm.runInNewContext(script, context);
  await new Promise(resolve => setImmediate(resolve));
  return { elements, requests };
}

function snapshot(elements) {
  return {
    image: elements['[data-scene-image]'].src,
    alt: elements['[data-scene-image]'].alt,
    source: elements['[data-scene-image]'].dataset.sceneSource,
    date: elements['[data-scene-date]'].textContent,
    imageDetail: elements['[data-scene-image-link]'].href,
    download: elements['[data-scene-download]'].href,
    position: elements['[data-scene-position]'].textContent
  };
}

test('homepage commits dated image, detail, download, source, and position only after decode', async () => {
  const pendingDecode = deferred();
  const targetUrl = 'https://upload.wikimedia.org/2026-08-12.jpg';
  const { elements } = await homeHarness({ decodeByUrl: new Map([[targetUrl, pendingDecode]]) });
  const before = snapshot(elements);
  const pending = elements['[data-scene-action="previous"]'].click();

  assert.deepEqual(snapshot(elements), before);
  assert.equal(elements['[data-scene-action="previous"]'].disabled, true);
  assert.equal(elements['[data-scene-action="next"]'].disabled, true);
  pendingDecode.resolve();
  await pending;

  assert.deepEqual(snapshot(elements), {
    image: targetUrl,
    alt: 'Scene 2026-08-12',
    source: 'https://commons.wikimedia.org/wiki/2026-08-12',
    date: '08.12',
    imageDetail: '/scene/?date=2026-08-12',
    download: '/api/daily-scene/download?date=2026-08-12',
    position: '2 / 5'
  });
});

test('homepage preserves its complete committed scene on fetch and decode failure', async () => {
  const fetchFailure = await homeHarness({ fetchRejects: ['2026-08-12'] });
  const beforeFetch = snapshot(fetchFailure.elements);
  await fetchFailure.elements['[data-scene-action="previous"]'].click();
  assert.deepEqual(snapshot(fetchFailure.elements), beforeFetch);
  assert.match(fetchFailure.elements['[data-scene-status]'].textContent, /未能载入/);

  const rejectedDecode = deferred();
  const decodeFailure = await homeHarness({ decodeByUrl: new Map([[
    'https://upload.wikimedia.org/2026-08-12.jpg', rejectedDecode
  ]]) });
  const beforeDecode = snapshot(decodeFailure.elements);
  const pending = decodeFailure.elements['[data-scene-action="previous"]'].click();
  rejectedDecode.reject(new Error('decode failed'));
  await pending;
  assert.deepEqual(snapshot(decodeFailure.elements), beforeDecode);
});

test('homepage disables bounded endpoints and reuses a decoded scene from cache', async () => {
  const { elements, requests } = await homeHarness();
  assert.equal(elements['[data-scene-action="next"]'].disabled, true);

  for (let index = 0; index < 4; index += 1) await elements['[data-scene-action="previous"]'].click();
  assert.equal(elements['[data-scene-position]'].textContent, '5 / 5');
  assert.equal(elements['[data-scene-action="previous"]'].disabled, true);
  assert.equal(elements['[data-scene-action="next"]'].disabled, false);

  for (let index = 0; index < 4; index += 1) await elements['[data-scene-action="next"]'].click();

  assert.equal(elements['[data-scene-position]'].textContent, '1 / 5');
  assert.equal(elements['[data-scene-action="next"]'].disabled, true);
  assert.deepEqual(requests, DATE_KEYS.map(date => `/api/daily-scene?date=${date}`));
});
