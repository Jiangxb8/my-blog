'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { renderHome } = require('../scripts/lib/personal-desktop-template');

const model = {
  site: { title: 'Uriosh', url: 'https://uriosh.com' },
  identity: {
    name: 'Uriosh',
    status: '持续记录中',
    heading: '你好，我是 Uriosh。',
    summary: '记录研究、构建与生活。',
    location: '北京'
  },
  routes: {
    writing: '/writing/',
    projects: '/projects/',
    moments: '/moments/',
    recommendations: '/recommendations/',
    links: '/links/',
    about: '/about/'
  },
  social: [
    { label: 'GitHub', url: 'https://github.com/Jiangxb8', enabled: true, icon: 'github-logo' },
    { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Ruijie-Yao-2?ev=hdr_xprf', enabled: true, icon: 'graduation-cap' }
  ],
  scenes: [{ src: '/img/personal-desktop/today-scene.webp', alt: '雾色山湖与松林' }],
  projects: [{
    name: '研究札记',
    href: '/projects/#research-notes',
    image: '/img/personal-desktop/project-botanical.webp'
  }],
  moments: [{ src: '/img/personal-desktop/moment-lake.webp', alt: '湖边的安静片刻' }],
  music: {
    provider: 'qq',
    playlistId: '4641294751',
    shareUrl: 'https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev',
    title: '华语 live',
    songTitle: '晴天 (Live)',
    artist: '周杰伦',
    cover: '/img/personal-desktop/music-live.jpg'
  },
  latest: {
    title: '给互联网留下一点痕迹',
    path: '/2026/05/21/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2/',
    date: '2026.05.21',
    category: '随笔',
    cover: '/img/personal-desktop/article-pen.webp'
  },
  articlePaths: ['/2026/05/21/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2/'],
  generatedAt: '2026-08-12T00:00:00.000Z'
};

test('renders the approved content hierarchy as semantic landmarks', () => {
  const html = renderHome(model);

  assert.match(html, /<aside[^>]+class="desktop-sidebar"/);
  assert.match(html, /<main[^>]+class="desktop-canvas(?:\s[^"]+)?"/);
  assert.match(html, /给互联网留下一点痕迹/);
  assert.match(html, /href="\/writing\/"/);
  assert.match(html, /href="\/projects\/"/);
  assert.match(html, /href="\/moments\/"/);
});

test('renders enabled profile URLs with truthful external states', () => {
  const html = renderHome(model);

  assert.match(html, /href="https:\/\/github\.com\/Jiangxb8"/);
  assert.match(html, /href="https:\/\/www\.researchgate\.net\/profile\/Ruijie-Yao-2\?ev=hdr_xprf"/);
  assert.doesNotMatch(html, /javascript:void\(0\)/);
  assert.doesNotMatch(html, /href=""/);
});

test('renders QQ music with a native in-page player and secondary official fallback', () => {
  const html = renderHome(model);

  assert.match(html, /class="music-capsule"/);
  assert.match(html, /晴天 \(Live\)/);
  assert.match(html, /<audio[^>]+class="music-audio"[^>]+preload="none"/);
  assert.match(html, /<button[^>]+class="round-control music-toggle"[^>]+aria-label="播放音乐"/);
  assert.match(html, /class="music-fallback"[^>]+href="https:\/\/c6\.y\.qq\.com\/base\/fcgi-bin\/u\?__=sgk12msraVev"/);
  assert.match(html, /class="music-status"[^>]*>点击播放<\/span>/);
  assert.match(html, /data-provider="qq" data-playlist-id="4641294751"/);
  assert.doesNotMatch(html, /autoplay/);
  assert.doesNotMatch(html, /<a[^>]+class="round-control music-toggle"/);
});

test('renders accessible previous, play and next music controls', () => {
  const html = renderHome(model);

  assert.match(html, /<button[^>]+class="music-control music-previous"[^>]+aria-label="上一首"[^>]*>[\s\S]*ph-skip-back/);
  assert.match(html, /<button[^>]+class="round-control music-toggle"[^>]+aria-label="播放音乐"[^>]*>[\s\S]*ph-play/);
  assert.match(html, /<button[^>]+class="music-control music-next"[^>]+aria-label="下一首"[^>]*>[\s\S]*ph-skip-forward/);
});

test('renders the compact identity card as one about-page link', () => {
  const html = renderHome(model);

  assert.match(html, /<section class="identity-object desktop-object"[^>]*>[\s\S]*<a class="identity-link" href="\/about\/"[^>]*>[\s\S]*你好，我是 Uriosh。/);
  assert.match(html, /<a class="identity-link"[^>]*>[\s\S]*<span class="identity-avatar-frame">[\s\S]*class="identity-avatar"/);
  assert.match(html, /class="identity-more"[^>]*>了解更多[\s\S]*ph-arrow-right/);
});

test('removes redundant homepage pills and arrow controls', () => {
  const html = renderHome(model);

  assert.doesNotMatch(html, /scene-shuffle/);
  assert.doesNotMatch(html, /identity-location/);
  assert.doesNotMatch(html, /identity-dot/);
  assert.doesNotMatch(html, /article-arrow/);
  assert.doesNotMatch(html, /wander-arrow/);
});

test('renders an always-visible month calendar without a dialog', () => {
  const html = renderHome(model);

  assert.match(html, /<section class="calendar-card desktop-object"/);
  assert.match(html, /data-calendar-grid/);
  assert.doesNotMatch(html, /id="home-calendar"/);
  assert.doesNotMatch(html, /class="date-disc/);
});

test('renders calendar month navigation and a today action', () => {
  const html = renderHome(model);

  assert.match(html, /class="calendar-control calendar-previous"[^>]+aria-label="上一个月"/);
  assert.match(html, /class="calendar-control calendar-next"[^>]+aria-label="下一个月"/);
  assert.match(html, /class="calendar-today"[^>]*>回到今天<\/button>/);
});

test('renders random walk in the former date slot and embeds the month calendar', () => {
  const html = renderHome(model);

  assert.match(html, /<section class="wander-object desktop-object">[\s\S]*随机漫游[\s\S]*compass\.webp/);
  assert.match(html, /<section class="calendar-card desktop-object"/);
  assert.match(html, /data-calendar-grid/);
  assert.doesNotMatch(html, /class="date-disc/);
  assert.doesNotMatch(html, /id="home-calendar"/);
});

test('renders site statistics as loading state without fabricated values', () => {
  const html = renderHome(model);

  assert.match(html, /class="site-stats"/);
  assert.match(html, /data-stat="views"[^>]*>—<\/strong>/);
  assert.match(html, /data-stat="likes"[^>]*>—<\/strong>/);
  assert.match(html, /class="[^"]*site-like-toggle[^"]*"[^>]+aria-pressed="false"/);
  assert.match(html, /class="stats-mode"[^>]*>正在读取<\/span>/);
});

test('escapes post and profile text before inserting it into HTML', () => {
  const html = renderHome({
    ...model,
    latest: { ...model.latest, title: '<script>alert(1)</script>' },
    social: [{ label: '<b>unsafe</b>', url: '', enabled: false, icon: 'link' }]
  });

  assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.match(html, /&lt;b&gt;unsafe&lt;\/b&gt;/);
});

test('uses the supplied Uriosh portrait for every homepage identity avatar', () => {
  const html = renderHome(model);
  const matches = html.match(/\/img\/personal-desktop\/avatar-uriosh\.webp/g) || [];
  assert.equal(matches.length, 3);
  assert.doesNotMatch(html, /avatar-mountain\.webp/);
});

test('renders a keyboard-accessible scene detail affordance', () => {
  const html = renderHome(model);
  assert.match(html, /class="scene-detail-link"[^>]+href="\/scene\/"[^>]+aria-label="查看并下载高清图"/);
  assert.match(html, /class="scene-detail-link"[\s\S]*ph-download-simple/);
  assert.match(html, /class="scene-image"[^>]+data-scene-image/);
});
