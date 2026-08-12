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
  return {
    textContent: initial.textContent || '',
    hidden: Boolean(initial.hidden),
    src: initial.src || '',
    alt: initial.alt || '',
    href: initial.href || '',
    getAttribute(name) { return name === 'src' ? this.src : attributes.get(name) ?? null; },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    removeAttribute(name) {
      attributes.delete(name);
      if (name === 'href') this.href = '';
      if (name === 'download') delete this.download;
    },
    querySelector() { return this.label; },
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
    '[data-scene-download]': element({ href: '/api/daily-scene/download', label: element({ textContent: '下载高清原图' }) }),
    '[data-scene-source]': element({ hidden: true })
  };
  const gallery = element({ attributes: { 'aria-busy': 'true' } });
  gallery.querySelector = selector => elements[selector];
  return { elements, gallery };
}

function clientRoot(fetcher) {
  const { elements, gallery } = sceneDom();
  return {
    root: {
      document: { querySelector: selector => selector === '[data-scene-gallery]' ? gallery : null },
      location: { search: '?date=2026-08-12' },
      fetch: fetcher,
      Image: class {
        set src(value) { this.currentSrc = value; }
        decode() { return Promise.resolve(); }
      },
      PersonalDesktopCore: {
        formatDateKey: () => '2026-08-12',
        normalizeDailyScenePayload: payload => payload
      }
    },
    elements,
    gallery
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
