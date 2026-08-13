'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildHomeModel,
  normalizeExternalLink
} = require('../scripts/lib/personal-desktop-model');

const olderPost = {
  title: '较早的文章',
  date: new Date('2026-04-01T09:00:00+08:00'),
  path: '2026/04/01/较早的文章/',
  categories: { toArray: () => [{ name: '记录' }] },
  cover: '/img/older.webp'
};

const newestPost = {
  title: '给互联网留下一点痕迹',
  date: new Date('2026-05-21T09:34:25+08:00'),
  path: '2026/05/21/我的第一篇博客/',
  categories: { toArray: () => [{ name: '随笔' }] },
  cover: '/img/personal-desktop/article-pen.webp'
};

const config = {
  title: 'Uriosh',
  url: 'https://uriosh.com'
};

const homeData = {
  identity: {
    name: 'Uriosh',
    status: '持续记录中',
    heading: '你好，我是 Uriosh。',
    summary: '记录研究、构建与生活。',
    location: '北京'
  },
  routes: { writing: '/writing/' },
  social: [
    { label: 'GitHub', url: 'https://github.com/Jiangxb8' },
    { label: '稀土掘金', url: 'https://juejin.cn/user/2134597740270281' },
    { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Ruijie-Yao-2?ev=hdr_xprf' }
  ],
  scenes: [{ src: '/img/personal-desktop/today-scene.webp', alt: '雾色山湖' }],
  projects: [],
  moments: [],
  music: { sources: [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlist_id: '4641294751', share_url: 'https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev' },
    { id: 'playable', label: '可播放精选', kind: 'history' },
    { id: 'ambient', label: '轻音乐', kind: 'direct', tracks: [{ id: 'etherea', title: 'Etherea', artist: 'Colin Ross', url: 'https://upload.wikimedia.org/example.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', source_url: 'https://commons.wikimedia.org/wiki/File:Etherea.ogg', license_name: 'CC BY-SA 3.0' }] }
  ], fallback_cover: '/img/personal-desktop/music-live.jpg' }
};

const now = new Date('2026-08-12T08:00:00+08:00');

test('selects the newest published post and keeps its encoded path', () => {
  const model = buildHomeModel({
    posts: [olderPost, newestPost],
    config,
    data: homeData,
    now
  });

  assert.equal(model.latest.title, '给互联网留下一点痕迹');
  assert.equal(
    model.latest.path,
    '/2026/05/21/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2/'
  );
  assert.equal(model.latest.date, '2026.05.21');
  assert.equal(model.latest.category, '随笔');
});

test('excludes explicitly unpublished posts from the latest article', () => {
  const model = buildHomeModel({
    posts: [{ ...newestPost, title: '草稿', published: false }, olderPost],
    config,
    data: homeData,
    now
  });

  assert.equal(model.latest.title, '较早的文章');
});

test('marks an external profile disabled when its URL is empty', () => {
  assert.deepEqual(normalizeExternalLink({ label: 'ResearchGate', url: '' }), {
    label: 'ResearchGate',
    url: '',
    enabled: false
  });
});

test('normalizes the three approved music sources and shared fallback cover', () => {
  const model = buildHomeModel({ posts: [newestPost], config, data: homeData, now });

  assert.deepEqual(model.music, {
    sources: [
      { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev', tracks: [] },
      { id: 'playable', label: '可播放精选', kind: 'history', playlistId: '', shareUrl: '', tracks: [] },
      { id: 'ambient', label: '轻音乐', kind: 'direct', playlistId: '', shareUrl: '', tracks: [{ id: 'etherea', title: 'Etherea', artist: 'Colin Ross', url: 'https://upload.wikimedia.org/example.ogg', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/ogg', sourceUrl: 'https://commons.wikimedia.org/wiki/File:Etherea.ogg', licenseName: 'CC BY-SA 3.0' }] }
    ],
    fallbackCover: '/img/personal-desktop/music-live.jpg'
  });
  assert.equal(model.social.find(link => link.label === '稀土掘金').enabled, true);
  assert.equal(model.social.find(link => link.label === 'ResearchGate').enabled, true);
});

test('rejects unsupported music sources and unsafe direct audio URLs', () => {
  const model = buildHomeModel({
    posts: [newestPost],
    config,
    data: {
      ...homeData,
      music: { sources: [{ id: 'unknown', label: 'Unknown', kind: 'unknown' }, { id: 'unsafe', label: 'Unsafe', kind: 'direct', tracks: [{ id: 'unsafe', title: 'Unsafe', artist: 'Artist', url: 'javascript:alert(1)', cover: '/img/personal-desktop/music-live.jpg', mime: 'audio/mpeg', source_url: 'https://example.com', license_name: 'CC0' }] }] }
    },
    now
  });

  assert.equal(model.music, null);
});

test('accepts a Hexo-style post collection and exposes encoded random paths', () => {
  const model = buildHomeModel({
    posts: { toArray: () => [olderPost, newestPost] },
    config,
    data: homeData,
    now
  });

  assert.deepEqual(model.articlePaths, [
    '/2026/05/21/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2/',
    '/2026/04/01/%E8%BE%83%E6%97%A9%E7%9A%84%E6%96%87%E7%AB%A0/'
  ]);
});
