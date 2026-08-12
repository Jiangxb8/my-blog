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
    { label: 'ResearchGate', url: '', enabled: false, icon: 'graduation-cap' }
  ],
  scenes: [{ src: '/img/personal-desktop/today-scene.webp', alt: '雾色山湖与松林' }],
  projects: [{
    name: '研究札记',
    href: '/projects/#research-notes',
    image: '/img/personal-desktop/project-botanical.webp'
  }],
  moments: [{ src: '/img/personal-desktop/moment-lake.webp', alt: '湖边的安静片刻' }],
  music: null,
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

test('renders enabled and missing profile URLs with truthful states', () => {
  const html = renderHome(model);

  assert.match(html, /href="https:\/\/github\.com\/Jiangxb8"/);
  assert.match(html, /aria-disabled="true"[^>]*>[\s\S]*?ResearchGate/);
  assert.doesNotMatch(html, /javascript:void\(0\)/);
  assert.doesNotMatch(html, /href=""/);
});

test('does not render the music capsule when music is null', () => {
  const html = renderHome(model);

  assert.doesNotMatch(html, /class="music-capsule"/);
  assert.doesNotMatch(html, /<audio/);
});

test('renders configured local music without autoplay', () => {
  const html = renderHome({
    ...model,
    music: {
      title: 'Close to You',
      artist: 'Carpenters',
      src: '/audio/close-to-you.mp3',
      cover: '/img/music-cover.webp'
    }
  });

  assert.match(html, /class="music-capsule"/);
  assert.match(html, /<audio[^>]+src="\/audio\/close-to-you\.mp3"/);
  assert.doesNotMatch(html, /autoplay/);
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
