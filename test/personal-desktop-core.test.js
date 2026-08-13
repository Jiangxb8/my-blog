'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  nextSceneIndex,
  sceneForDate,
  chooseRandomPath,
  formatCalendar,
  buildMonthCalendar,
  adjacentTrackIndex,
  shiftCalendarMonth,
  normalizePlaylistPayload,
  normalizeSiteStats,
  resolveTheme,
  filterSearchEntries,
  formatDateKey,
  recentDateKeys,
  createSceneNavigator,
  normalizeDailyScenePayload,
  loadDailyScene
} = require('../source/js/personal-desktop-core');

test('scene shuffle wraps without repeating the current scene', () => {
  assert.equal(nextSceneIndex(2, 3), 0);
  assert.equal(nextSceneIndex(0, 3), 1);
  assert.equal(nextSceneIndex(0, 1), 0);
  assert.equal(nextSceneIndex(0, 0), 0);
});

test('daily scene selection stays stable for a Beijing date key', () => {
  const scenes = ['first', 'second', 'third'];

  assert.equal(sceneForDate(scenes, '2026-08-12'), 'first');
  assert.equal(sceneForDate(scenes, '2026-08-13'), 'second');
  assert.equal(sceneForDate([], '2026-08-12'), undefined);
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

test('month calendar returns a Monday-first six-week grid and marks today', () => {
  const calendar = buildMonthCalendar(2026, 7, new Date('2026-08-12T08:00:00+08:00'));

  assert.equal(calendar.label, '2026年8月');
  assert.equal(calendar.cells.length, 42);
  assert.deepEqual(calendar.cells.slice(0, 6).map(cell => cell.day), [27, 28, 29, 30, 31, 1]);
  assert.equal(calendar.cells.find(cell => cell.isToday).day, 12);
  assert.equal(calendar.cells.find(cell => cell.day === 1 && cell.inMonth).weekday, 5);
});

test('music track navigation wraps in both directions', () => {
  assert.equal(adjacentTrackIndex(0, 3, -1), 2);
  assert.equal(adjacentTrackIndex(2, 3, 1), 0);
  assert.equal(adjacentTrackIndex(1, 0, 1), 0);
});

test('calendar month navigation crosses year boundaries', () => {
  assert.deepEqual(shiftCalendarMonth(2026, 0, -1), { year: 2025, monthIndex: 11 });
  assert.deepEqual(shiftCalendarMonth(2026, 11, 1), { year: 2027, monthIndex: 0 });
});

test('playlist payload keeps only complete https audio tracks', () => {
  assert.deepEqual(normalizePlaylistPayload([
    { name: '晴天', artist: '周杰伦', url: 'https://music.example/track.mp3', pic: 'https://music.example/cover.jpg' },
    { name: '缺少音频', artist: '某人', url: '', pic: 'https://music.example/cover.jpg' },
    { name: '不安全', artist: '某人', url: 'javascript:alert(1)', pic: '/cover.jpg' }
  ]), [{
    title: '晴天',
    artist: '周杰伦',
    url: 'https://music.example/track.mp3',
    cover: 'https://music.example/cover.jpg'
  }]);
});

test('site stats never expose negative or fabricated values', () => {
  assert.deepEqual(normalizeSiteStats({ views: 12, likes: 3, liked: true, mode: 'cloud' }), {
    views: 12,
    likes: 3,
    liked: true,
    mode: 'cloud'
  });
  assert.deepEqual(normalizeSiteStats({ views: -10, likes: 'unknown', liked: 1, mode: 'cloud' }), {
    views: null,
    likes: null,
    liked: false,
    mode: 'unavailable'
  });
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

test('formats a stable Beijing date key across UTC day boundaries', () => {
  assert.equal(formatDateKey(new Date('2026-08-11T16:30:00Z'), 'Asia/Shanghai'), '2026-08-12');
});

test('builds today plus four prior Beijing date keys', () => {
  assert.deepEqual(recentDateKeys(new Date('2026-08-13T03:00:00Z'), 5, 'Asia/Shanghai'), [
    '2026-08-13',
    '2026-08-12',
    '2026-08-11',
    '2026-08-10',
    '2026-08-09'
  ]);
});

test('scene navigation is bounded and reports a one-based position', () => {
  const navigator = createSceneNavigator(['2026-08-13', '2026-08-12'], '2026-08-13');

  assert.equal(navigator.current(), '2026-08-13');
  assert.equal(navigator.position(), 1);
  assert.equal(navigator.hasNext(), false);
  assert.equal(navigator.hasPrevious(), true);
  assert.equal(navigator.previous(), '2026-08-12');
  assert.equal(navigator.previous(), '2026-08-12');
  assert.equal(navigator.position(), 2);
  assert.equal(navigator.hasPrevious(), false);
  assert.equal(navigator.hasNext(), true);
  assert.equal(navigator.next(), '2026-08-13');
});

test('accepts only complete daily scene payloads', () => {
  assert.equal(normalizeDailyScenePayload({ date: '2026-08-12', title: 'Lake', previewUrl: 'https://upload.wikimedia.org/lake.jpg', originalUrl: 'https://upload.wikimedia.org/lake.jpg' }).title, 'Lake');
  assert.equal(normalizeDailyScenePayload({ date: 'bad', previewUrl: 'javascript:alert(1)' }), null);
});

test('loads one dated contract and waits for decode before returning the remote scene', async () => {
  const events = [];
  let fetches = 0;
  const fetcher = async url => {
    fetches += 1;
    events.push(`fetch:${url}`);
    return Response.json({
      date: '2026-08-12',
      title: 'Lake',
      previewUrl: 'https://upload.wikimedia.org/lake.jpg',
      originalUrl: 'https://upload.wikimedia.org/lake.jpg'
    });
  };
  const createImage = () => ({
    set src(value) { events.push(`src:${value}`); },
    async decode() { events.push('decode'); }
  });

  const scene = await loadDailyScene('2026-08-12', fetcher, createImage);

  assert.equal(fetches, 1);
  assert.equal(scene.title, 'Lake');
  assert.deepEqual(events, [
    'fetch:/api/daily-scene?date=2026-08-12',
    'src:https://upload.wikimedia.org/lake.jpg',
    'decode'
  ]);
});

test('returns no remote scene when fetch or decode fails', async () => {
  const payload = {
    date: '2026-08-12',
    title: 'Lake',
    previewUrl: 'https://upload.wikimedia.org/lake.jpg',
    originalUrl: 'https://upload.wikimedia.org/lake.jpg'
  };

  assert.equal(await loadDailyScene('2026-08-12', async () => { throw new Error('offline'); }, () => ({})), null);
  assert.equal(await loadDailyScene('2026-08-12', async () => Response.json(payload), () => ({
    set src(_value) {},
    async decode() { throw new Error('decode failed'); }
  })), null);
});
