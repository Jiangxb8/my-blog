'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  renderInnerPage,
  normalizeInnerPost
} = require('../scripts/lib/personal-inner-template');

const routes = {
  writing: '/writing/',
  projects: '/projects/',
  moments: '/moments/',
  recommendations: '/recommendations/',
  links: '/links/',
  tools: '/tools/',
  about: '/about/',
  scene: '/scene/'
};

const social = [
  { label: 'GitHub', url: 'https://github.com/Jiangxb8', icon: 'github-logo' },
  { label: '邮箱', url: 'mailto:jiangxb0504@gmail.com', icon: 'envelope-simple' },
  { label: '稀土掘金', url: 'https://juejin.cn/user/2134597740270281', icon: 'stack' },
  { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Ruijie-Yao-2?ev=hdr_xprf', icon: 'graduation-cap' }
];

const music = { sources: [
  { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev', tracks: [] },
  { id: 'playable', label: '可播放精选', kind: 'history', playlistId: '', shareUrl: '', tracks: [] },
  { id: 'ambient', label: '轻音乐', kind: 'direct', playlistId: '', shareUrl: '', tracks: [] }
], fallbackCover: '/img/personal-desktop/music-live.jpg' };

const pages = {
  about: {
    title: '关于网站',
    summary: '一张长期使用的个人书桌。',
    sections: [{ title: '你好，我是 Uriosh', body: '记录研究、构建与生活。' }]
  },
  projects: {
    title: '项目与实验',
    summary: '持续生长的工作台。',
    items: [{ id: 'research-notes', title: '研究札记', description: '整理可复用的研究记录。', image: '/img/personal-desktop/project-botanical.webp' }]
  },
  moments: {
    title: '片刻',
    summary: '一些不需要写成长文章的画面。',
    items: [{ title: '柔光中的枝叶', description: '时间暂时慢下来。', image: '/img/personal-desktop/moment-botanical.webp' }]
  },
  recommendations: {
    title: '推荐分享',
    summary: '真正愿意再次访问的内容。',
    groups: [{ title: '网站', items: [{ title: 'Awwwards', description: '设计参考。', url: 'https://www.awwwards.com/' }] }]
  },
  links: {
    title: '友链',
    summary: '值得持续阅读的站点。',
    items: [{ title: 'ooo.run', description: '参考的博客', url: 'https://ooo.run', avatar: 'https://ooo.run/favicon.ico' }]
  }
};

const post = normalizeInnerPost({
  title: '给互联网留下一点痕迹',
  path: '2026/05/21/我的第一篇博客/',
  date: new Date('2026-05-21T09:34:25+08:00'),
  categories: { toArray: () => [{ name: '随笔' }] },
  tags: { toArray: () => [{ name: '生活' }] },
  excerpt: '<p>搭建博客的初衷。</p>'
});

function render(route, extra = {}) {
  return renderInnerPage({
    route,
    site: { title: 'Uriosh', url: 'https://uriosh.com' },
    routes,
    social,
    pages,
    music,
    posts: [post],
    links: pages.links.items,
    ...extra
  });
}

test('renders a shared floating navigation with route-aware current state', () => {
  const html = render('projects');

  assert.match(html, /class="inner-floating-nav"/);
  assert.match(html, /href="\/projects\/"[^>]+aria-current="page"/);
  assert.match(html, /href="\/writing\/"/);
  assert.match(html, /href="\/about\/"/);
  assert.match(html, /vendor\/phosphor\/regular\/style\.css/);
});

test('inner pages include the shared dock and tools navigation', () => {
  const html = render('about');
  assert.match(html, /data-music-dock/);
  assert.match(html, /href="\/tools\/"[^>]*>[^<]*|工具箱/);
  assert.equal((html.match(/<audio/g) || []).length, 1);
  assert.match(html, /href="\/css\/personal-music\.css"/);
  assert.match(html, /src="\/js\/personal-music-core\.js"[\s\S]*src="\/js\/personal-music\.js"/);
});

test('renders writing view tabs and keeps encoded article permalinks', () => {
  const html = render('writing');

  assert.match(html, /data-writing-view="month"/);
  assert.match(html, />月<\/button>/);
  assert.match(html, />年<\/button>/);
  assert.match(html, />分类<\/button>/);
  assert.match(html, /href="\/2026\/05\/21\/%E6%88%91%E7%9A%84%E7%AC%AC%E4%B8%80%E7%AF%87%E5%8D%9A%E5%AE%A2\/"/);
  assert.match(html, /给互联网留下一点痕迹/);
});

test('renders truthful route-specific content and safe external links', () => {
  const projectsHtml = render('projects');
  const momentsHtml = render('moments');
  const aboutHtml = render('about');
  const linksHtml = render('links');

  assert.match(projectsHtml, /id="research-notes"/);
  assert.match(momentsHtml, /moment-botanical\.webp/);
  assert.match(aboutHtml, /https:\/\/juejin\.cn\/user\/2134597740270281/);
  assert.match(aboutHtml, /ResearchGate/);
  assert.match(linksHtml, /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(aboutHtml, /学历|职称|论文成果/);
});

test('escapes page data and rejects unsafe external URLs', () => {
  const html = render('recommendations', {
    pages: {
      ...pages,
      recommendations: {
        ...pages.recommendations,
        groups: [{ title: '<script>', items: [{ title: 'unsafe', description: 'x', url: 'javascript:alert(1)' }] }]
      }
    }
  });

  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(html, /javascript:alert/);
  assert.doesNotMatch(html, /href=""/);
});

test('uses the supplied Uriosh portrait in the shared inner-page brand', () => {
  const html = render('about');
  assert.match(html, /class="inner-brand"[\s\S]*avatar-uriosh\.webp/);
  assert.doesNotMatch(html, /avatar-mountain\.webp/);
});

test('renders the daily scene gallery with truthful attribution and download controls', () => {
  const html = render('scene');
  assert.match(html, /data-scene-gallery/);
  assert.match(html, /data-scene-full/);
  assert.match(html, /data-scene-title/);
  assert.match(html, /data-scene-artist/);
  assert.match(html, /data-scene-license/);
  assert.match(html, /data-scene-source/);
  assert.match(html, /data-scene-download/);
  assert.match(html, /\/js\/personal-scene\.js/);
  assert.match(html, /正在获取今日图片/);
  assert.match(html, /data-scene-action="previous"[^>]+aria-label="上一张图片"/);
  assert.match(html, /data-scene-action="next"[^>]+aria-label="下一张图片"/);
  assert.match(html, /data-scene-position[^>]*>1 \/ 5</);
});

test('renders one active tools workspace with local conversion, date modes, and currency selection markup', () => {
  const html = render('tools');
  assert.match(html, /data-tools-workspace/);
  assert.match(html, /data-tool-select="convert"[\s\S]*data-tool-select="date"[\s\S]*data-tool-select="currency"/);
  assert.match(html, /仅在本机处理/);
  assert.match(html, /accept="image\/png,image\/jpeg,image\/webp"/);
  assert.match(html, /data-date-mode[\s\S]*difference[\s\S]*shift/);
  assert.match(html, /data-currency-form/);
  assert.match(html, /data-currency-swap/);
  assert.match(html, /data-currency-submit/);
  assert.match(html, /href="\/css\/personal-tools\.css"/);
  assert.match(html, /src="\/js\/personal-tools-core\.js"[\s\S]*src="\/js\/personal-tools\.js"/);
});

test('places the exact POTD date eyebrow above a geometry-reserved image stage', () => {
  const html = render('scene');
  const eyebrow = html.indexOf('WIKIMEDIA COMMONS · PICTURE OF THE DAY');
  const figure = html.indexOf('class="scene-gallery-figure"');

  assert.ok(eyebrow > -1);
  assert.ok(eyebrow < figure);
  assert.match(html, /data-scene-eyebrow[\s\S]*data-scene-date[\s\S]*scene-gallery-figure/);
  assert.match(html, /data-scene-full[^>]+width="1600"[^>]+height="1000"/);
});
