'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  nextSceneIndex,
  chooseRandomPath,
  formatCalendar,
  resolveTheme,
  filterSearchEntries
} = require('../source/js/personal-desktop-core');

test('scene shuffle wraps without repeating the current scene', () => {
  assert.equal(nextSceneIndex(2, 3), 0);
  assert.equal(nextSceneIndex(0, 3), 1);
  assert.equal(nextSceneIndex(0, 1), 0);
  assert.equal(nextSceneIndex(0, 0), 0);
});

test('random walk selects an in-range path from a literal random value', () => {
  const paths = ['/first/', '/second/', '/third/'];

  assert.equal(chooseRandomPath(paths, 0), '/first/');
  assert.equal(chooseRandomPath(paths, 0.5), '/second/');
  assert.equal(chooseRandomPath(paths, 0.999), '/third/');
  assert.equal(chooseRandomPath([], 0.5), '');
});

test('calendar formats a Beijing date with two-digit month and day', () => {
  assert.deepEqual(
    formatCalendar(new Date('2026-08-12T08:00:00+08:00'), 'Asia/Shanghai'),
    { month: '08', day: '12', weekday: 'WED' }
  );
});

test('theme resolution prefers a valid saved choice and otherwise uses the system', () => {
  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('sepia', true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
});

test('search filters title and plain-text content case-insensitively', () => {
  const entries = [
    { title: '给互联网留下一点痕迹', content: '记录生活与想法', url: '/trace/' },
    { title: 'Research Notes', content: 'Atmospheric retrieval notes', url: '/research/' }
  ];

  assert.deepEqual(
    filterSearchEntries(entries, '互联网').map(item => item.title),
    ['给互联网留下一点痕迹']
  );
  assert.deepEqual(
    filterSearchEntries(entries, 'RETRIEVAL').map(item => item.title),
    ['Research Notes']
  );
  assert.deepEqual(filterSearchEntries(entries, '   '), []);
});
