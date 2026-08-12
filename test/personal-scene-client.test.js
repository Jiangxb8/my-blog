'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildSceneUrls,
  fallbackAssetState,
  sceneAssetState
} = require('../source/js/personal-scene');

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
