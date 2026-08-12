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
    { label: 'ResearchGate', url: '' }
  ],
  scenes: [{ src: '/img/personal-desktop/today-scene.webp', alt: '雾色山湖' }],
  projects: [],
  moments: [],
  music: { src: '', cover: '' }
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

test('hides optional music when no local source is configured', () => {
  const model = buildHomeModel({ posts: [newestPost], config, data: homeData, now });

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
