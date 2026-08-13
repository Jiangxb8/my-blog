'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildSceneUrls,
  fallbackAssetState,
  sceneAssetState,
  init
} = require('../source/js/personal-scene');

function element(initial = {}) {
  const attributes = new Map(Object.entries(initial.attributes || {}));
  const listeners = new Map();
  return {
    textContent: initial.textContent || '',
    hidden: Boolean(initial.hidden),
    src: initial.src || '',
    alt: initial.alt || '',
    href: initial.href || '',
    disabled: Boolean(initial.disabled),
    getAttribute(name) { return name === 'src' ? this.src : attributes.get(name) ?? null; },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    removeAttribute(name) {
      attributes.delete(name);
      if (name === 'href') this.href = '';
      if (name === 'download') delete this.download;
    },
    querySelector() { return this.label; },
    addEventListener(type, listener) { listeners.set(type, listener); },
    async click() { return listeners.get('click')?.(); },
    label: initial.label || null,
    attributes
  };
}

function sceneDom() {
  const elements = {
    '[data-scene-full]': element({ src: '/img/personal-desktop/today-scene.webp', alt: '雾色山湖与松林' }),
    '.scene-gallery-status': element({ textContent: '正在获取今日图片' }),
    '[data-scene-title]': element({ textContent: '今日一景' }),
    '[data-scene-description]': element({ textContent: '正在读取图片说明。' }),
    '[data-scene-artist]': element({ textContent: '—' }),
    '[data-scene-license]': element({ textContent: '—' }),
    '[data-scene-dimensions]': element({ textContent: '—' }),
    '[data-scene-date]': element(),
    '[data-scene-position]': element({ textContent: '1 / 5' }),
    '[data-scene-action="previous"]': element(),
    '[data-scene-action="next"]': element({ disabled: true }),
    '[data-scene-download]': element({ href: '/api/daily-scene/download', label: element({ textContent: '下载高清原图' }) }),
    '[data-scene-source]': element({ hidden: true })
  };
  const gallery = element({ attributes: { 'aria-busy': 'true' } });
  gallery.querySelector = selector => elements[selector];
  return { elements, gallery };
}

function scenePayload(date, title = `Scene ${date}`) {
  return {
    date,
    title,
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

function clientRoot(fetcher, options = {}) {
  const { elements, gallery } = sceneDom();
  const historyCalls = [];
  return {
    root: {
      document: { querySelector: selector => selector === '[data-scene-gallery]' ? gallery : null },
      location: { search: options.search || '?date=2026-08-12' },
      history: { replaceState(_state, _title, url) { historyCalls.push(url); } },
      fetch: fetcher,
      Image: class {
        set src(value) { this.currentSrc = value; }
        decode() {
          if (options.decodeRejects?.includes(this.currentSrc)) return Promise.reject(new Error('decode failed'));
          return options.decodeDeferred?.get(this.currentSrc)?.promise || Promise.resolve();
        }
      },
      PersonalDesktopCore: {
        ...require('../source/js/personal-desktop-core'),
        recentDateKeys: () => ['2026-08-13', '2026-08-12', '2026-08-11', '2026-08-10', '2026-08-09']
      }
    },
    elements,
    gallery,
    historyCalls
  };
}

test('builds metadata and download URLs with the same encoded date', () => {
  assert.deepEqual(buildSceneUrls('2026-08-12'), {
    apiUrl: '/api/daily-scene?date=2026-08-12',
    downloadUrl: '/api/daily-scene/download?date=2026-08-12'
  });
});

test('fetch or decode failure preserves and downloads the displayed local asset', () => {
  assert.deepEqual(fallbackAssetState('/img/personal-desktop/today-scene.webp'), {
    imageUrl: '/img/personal-desktop/today-scene.webp',
    downloadUrl: '/img/personal-desktop/today-scene.webp',
    downloadName: 'today-scene.webp'
  });
});

test('a normalized fallback displays and downloads its original local asset', () => {
  assert.deepEqual(sceneAssetState({
    isFallback: true,
    previewUrl: '/img/personal-desktop/today-scene.webp',
    originalUrl: '/img/personal-desktop/today-scene-forest.webp'
  }), {
    imageUrl: '/img/personal-desktop/today-scene-forest.webp',
    downloadUrl: '/img/personal-desktop/today-scene-forest.webp',
    downloadName: 'today-scene-forest.webp'
  });
});

test('fetch failure atomically renders truthful local fallback fields', async () => {
  const { root, elements, gallery } = clientRoot(async () => { throw new Error('offline'); });

  await init(root);

  assert.equal(elements['[data-scene-full]'].src, '/img/personal-desktop/today-scene.webp');
  assert.equal(elements['[data-scene-title]'].textContent, '雾色山湖与松林');
  assert.equal(elements['[data-scene-description]'].textContent, '当前显示站内本地备用图片。');
  assert.equal(elements['[data-scene-artist]'].textContent, '本地备用图片');
  assert.equal(elements['[data-scene-license]'].textContent, '本地备用图片');
  assert.equal(elements['[data-scene-license]'].href, '');
  assert.equal(elements['[data-scene-dimensions]'].textContent, '—');
  assert.equal(elements['[data-scene-source]'].hidden, true);
  assert.equal(elements['[data-scene-source]'].href, '');
  assert.equal(elements['[data-scene-download]'].href, '/img/personal-desktop/today-scene.webp');
  assert.equal(elements['[data-scene-download]'].label.textContent, '下载备用原图');
  assert.equal(elements['.scene-gallery-status'].textContent, '网络不可用，已显示本地备用图片');
  assert.equal(gallery.attributes.get('aria-busy'), 'false');
});

test('normalized fallback replaces every remote attribution field as one local state', async () => {
  const fallback = {
    date: '2026-08-12',
    title: '薄雾中的松林溪流',
    description: '薄雾中的松林溪流',
    artist: '本地备用图片',
    licenseName: '本地备用图片',
    licenseUrl: '',
    sourcePage: '',
    previewUrl: '/img/personal-desktop/today-scene-forest.webp',
    originalUrl: '/img/personal-desktop/today-scene-forest.webp',
    width: null,
    height: null,
    isFallback: true
  };
  const { root, elements } = clientRoot(async () => Response.json(fallback));

  await init(root);

  assert.equal(elements['[data-scene-full]'].src, fallback.originalUrl);
  assert.equal(elements['[data-scene-title]'].textContent, fallback.title);
  assert.equal(elements['[data-scene-artist]'].textContent, '本地备用图片');
  assert.equal(elements['[data-scene-license]'].textContent, '本地备用图片');
  assert.equal(elements['[data-scene-license]'].href, '');
  assert.equal(elements['[data-scene-dimensions]'].textContent, '—');
  assert.equal(elements['[data-scene-source]'].hidden, true);
  assert.equal(elements['[data-scene-source]'].href, '');
  assert.equal(elements['[data-scene-download]'].href, fallback.originalUrl);
  assert.equal(elements['[data-scene-download]'].label.textContent, '下载备用原图');
});

test('detail navigation swaps all dated fields after decode and updates the URL', async () => {
  const requests = [];
  const { root, elements, historyCalls } = clientRoot(async url => {
    requests.push(url);
    const date = new URL(url, 'https://uriosh.com').searchParams.get('date');
    return Response.json(scenePayload(date));
  });

  await init(root);
  await elements['[data-scene-action="previous"]'].click();

  assert.equal(elements['[data-scene-full]'].src, 'https://upload.wikimedia.org/2026-08-11.jpg');
  assert.equal(elements['[data-scene-title]'].textContent, 'Scene 2026-08-11');
  assert.equal(elements['[data-scene-date]'].textContent, '2026-08-11');
  assert.equal(elements['[data-scene-download]'].href, '/api/daily-scene/download?date=2026-08-11');
  assert.equal(elements['[data-scene-source]'].href, 'https://commons.wikimedia.org/wiki/2026-08-11');
  assert.equal(elements['[data-scene-position]'].textContent, '3 / 5');
  assert.deepEqual(historyCalls, ['/scene/?date=2026-08-12', '/scene/?date=2026-08-11']);
  assert.deepEqual(requests, [
    '/api/daily-scene?date=2026-08-12',
    '/api/daily-scene?date=2026-08-11'
  ]);
});

test('detail navigation preserves the complete current scene when the next fetch fails', async () => {
  const { root, elements, historyCalls } = clientRoot(async url => {
    const date = new URL(url, 'https://uriosh.com').searchParams.get('date');
    if (date === '2026-08-11') throw new Error('offline');
    return Response.json(scenePayload(date));
  });

  await init(root);
  const initialSrc = elements['[data-scene-full]'].src;
  const initialTitle = elements['[data-scene-title]'].textContent;
  const initialDescription = elements['[data-scene-description]'].textContent;
  const initialArtist = elements['[data-scene-artist]'].textContent;
  const initialLicense = elements['[data-scene-license]'].textContent;
  const initialLicenseHref = elements['[data-scene-license]'].href;
  const initialDimensions = elements['[data-scene-dimensions]'].textContent;
  const initialDate = elements['[data-scene-date]'].textContent;
  const initialDownload = elements['[data-scene-download]'].href;
  const initialSource = elements['[data-scene-source]'].href;
  await elements['[data-scene-action="previous"]'].click();

  assert.equal(elements['[data-scene-full]'].src, initialSrc);
  assert.equal(elements['[data-scene-title]'].textContent, initialTitle);
  assert.equal(elements['[data-scene-description]'].textContent, initialDescription);
  assert.equal(elements['[data-scene-artist]'].textContent, initialArtist);
  assert.equal(elements['[data-scene-license]'].textContent, initialLicense);
  assert.equal(elements['[data-scene-license]'].href, initialLicenseHref);
  assert.equal(elements['[data-scene-dimensions]'].textContent, initialDimensions);
  assert.equal(elements['[data-scene-date]'].textContent, initialDate);
  assert.equal(elements['[data-scene-download]'].href, initialDownload);
  assert.equal(elements['[data-scene-source]'].href, initialSource);
  assert.equal(elements['[data-scene-position]'].textContent, '2 / 5');
  assert.match(elements['.scene-gallery-status'].textContent, /未能载入/);
  assert.deepEqual(historyCalls, ['/scene/?date=2026-08-12']);
});

test('detail keeps its committed position and fields while decode is pending, then preserves them if decode fails', async () => {
  let rejectDecode;
  const targetUrl = 'https://upload.wikimedia.org/2026-08-11.jpg';
  const decodeDeferred = new Map([[targetUrl, {
    promise: new Promise((_resolve, reject) => { rejectDecode = reject; })
  }]]);
  const { root, elements, historyCalls } = clientRoot(async url => {
    const date = new URL(url, 'https://uriosh.com').searchParams.get('date');
    return Response.json(scenePayload(date));
  }, { decodeDeferred });

  await init(root);
  const before = {
    image: elements['[data-scene-full]'].src,
    title: elements['[data-scene-title]'].textContent,
    description: elements['[data-scene-description]'].textContent,
    artist: elements['[data-scene-artist]'].textContent,
    license: elements['[data-scene-license]'].textContent,
    licenseHref: elements['[data-scene-license]'].href,
    dimensions: elements['[data-scene-dimensions]'].textContent,
    date: elements['[data-scene-date]'].textContent,
    download: elements['[data-scene-download]'].href,
    source: elements['[data-scene-source]'].href,
    position: elements['[data-scene-position]'].textContent
  };
  const pending = elements['[data-scene-action="previous"]'].click();

  assert.equal(elements['[data-scene-position]'].textContent, before.position);
  assert.equal(elements['[data-scene-full]'].src, before.image);
  assert.equal(elements['[data-scene-action="previous"]'].disabled, true);
  assert.equal(elements['[data-scene-action="next"]'].disabled, true);
  rejectDecode(new Error('decode failed'));
  await pending;

  assert.deepEqual({
    image: elements['[data-scene-full]'].src,
    title: elements['[data-scene-title]'].textContent,
    description: elements['[data-scene-description]'].textContent,
    artist: elements['[data-scene-artist]'].textContent,
    license: elements['[data-scene-license]'].textContent,
    licenseHref: elements['[data-scene-license]'].href,
    dimensions: elements['[data-scene-dimensions]'].textContent,
    date: elements['[data-scene-date]'].textContent,
    download: elements['[data-scene-download]'].href,
    source: elements['[data-scene-source]'].href,
    position: elements['[data-scene-position]'].textContent
  }, before);
  assert.deepEqual(historyCalls, ['/scene/?date=2026-08-12']);
});

test('detail navigation reuses a successfully decoded scene from its date cache', async () => {
  const requests = [];
  const { root, elements } = clientRoot(async url => {
    requests.push(url);
    const date = new URL(url, 'https://uriosh.com').searchParams.get('date');
    return Response.json(scenePayload(date));
  });

  await init(root);
  await elements['[data-scene-action="previous"]'].click();
  await elements['[data-scene-action="next"]'].click();

  assert.equal(elements['[data-scene-date]'].textContent, '2026-08-12');
  assert.deepEqual(requests, [
    '/api/daily-scene?date=2026-08-12',
    '/api/daily-scene?date=2026-08-11'
  ]);
});
