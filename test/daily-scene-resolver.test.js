'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const resolver = import('../functions/api/_daily-scene.js');

test('formats and validates Beijing calendar dates', async () => {
  const { beijingDateKey, isValidDateKey } = await resolver;
  assert.equal(beijingDateKey(new Date('2026-08-11T16:30:00Z')), '2026-08-12');
  assert.equal(isValidDateKey('2026-08-12'), true);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('javascript:alert(1)'), false);
});

test('resolves a Wikimedia POTD into a plain safe scene contract', async () => {
  const { resolveDailyScene } = await resolver;
  const calls = [];
  const fetcher = async url => {
    calls.push(String(url));
    if (calls.length === 1) {
      return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    }
    return Response.json({ query: { pages: [{
      title: 'File:Lake.jpg',
      imageinfo: [{
        width: 4000,
        height: 2500,
        thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg',
        url: 'https://upload.wikimedia.org/lake.jpg',
        descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg',
        extmetadata: {
          ImageDescription: { value: '<b>Misty lake</b> &amp; pines' },
          Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Lin">Lin</a>' },
          LicenseShortName: { value: 'CC BY-SA 4.0' },
          LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0' }
        }
      }]
    }] } });
  };

  const scene = await resolveDailyScene('2026-08-12', fetcher);
  assert.equal(scene.title, 'Lake');
  assert.equal(scene.description, 'Misty lake & pines');
  assert.equal(scene.artist, 'Lin');
  assert.equal(scene.previewUrl, 'https://upload.wikimedia.org/thumb/lake.jpg');
  assert.equal(scene.originalUrl, 'https://upload.wikimedia.org/lake.jpg');
  assert.equal(scene.isFallback, false);
  assert.match(calls[0], /Template%3APotd%2F2026-08-12/);
  assert.match(calls[1], /prop=imageinfo/);
});

test('rejects unsupported or unsafe remote media with a dated local fallback', async () => {
  const { beijingDateKey, fallbackScene, isValidDateKey, resolveDailyScene } = await resolver;
  const svgFetcher = async () => Response.json({
    query: { pages: [{ images: [{ title: 'File:Poster.svg' }] }] }
  });
  assert.deepEqual(await resolveDailyScene('2026-08-12', svgFetcher), fallbackScene('2026-08-12'));

  const failingFetcher = async () => { throw new Error('offline'); };
  assert.deepEqual(await resolveDailyScene('2026-08-13', failingFetcher), fallbackScene('2026-08-13'));

  let invalidFetches = 0;
  const invalidScene = await resolveDailyScene('javascript:alert(1)', async () => { invalidFetches += 1; });
  assert.equal(isValidDateKey(invalidScene.date), true);
  assert.equal(invalidScene.isFallback, true);
  assert.equal(invalidScene.date, beijingDateKey());
  assert.equal(invalidFetches, 0);

  let calls = 0;
  const unsafeUrlFetcher = async () => {
    calls += 1;
    if (calls === 1) return Response.json({ query: { pages: [{ images: [{ title: 'File:Lake.jpg' }] }] } });
    return Response.json({ query: { pages: [{ imageinfo: [{
      thumburl: 'https://upload.wikimedia.org/thumb/lake.jpg',
      url: 'http://upload.wikimedia.org/lake.jpg',
      descriptionurl: 'https://commons.wikimedia.org/wiki/File:Lake.jpg',
      extmetadata: {}
    }] }] } });
  };
  assert.deepEqual(await resolveDailyScene('2026-08-12', unsafeUrlFetcher), fallbackScene('2026-08-12'));
  assert.equal(calls, 2);
});

test('creates a safe dated download filename', async () => {
  const { downloadFilename } = await resolver;
  assert.equal(downloadFilename({ date: '2026-08-12', title: 'Lake / 雾', originalUrl: 'https://upload.wikimedia.org/lake.jpg' }), 'uriosh-daily-scene-2026-08-12-lake.jpg');
});
