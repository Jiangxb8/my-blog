'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { renderHome } = require('../scripts/lib/personal-desktop-template');

const desktopCss = fs.readFileSync(path.join(__dirname, '../source/css/personal-desktop.css'), 'utf8');
const musicCss = fs.readFileSync(path.join(__dirname, '../source/css/personal-music.css'), 'utf8');

function declarationsFor(css, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `missing CSS rule for ${selector}`);
  return match[1];
}

function reducedMotionBlock(css) {
  const marker = '@media (prefers-reduced-motion: reduce)';
  const start = css.indexOf(marker);
  assert.notEqual(start, -1, 'missing reduced-motion media query');
  return css.slice(start);
}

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
  music: { sources: [
    { id: 'qq', label: 'QQ音乐', kind: 'qq', playlistId: '4641294751', shareUrl: 'https://c6.y.qq.com/base/fcgi-bin/u?__=sgk12msraVev', tracks: [] },
    { id: 'playable', label: '可播放精选', kind: 'history', playlistId: '', shareUrl: '', tracks: [] },
    { id: 'ambient', label: '轻音乐', kind: 'direct', playlistId: '', shareUrl: '', tracks: [] }
  ], fallbackCover: '/img/personal-desktop/music-live.jpg' },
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

test('shared dock owns audio while homepage summary only mirrors controls', () => {
  const html = renderHome(model);

  assert.equal((html.match(/<audio/g) || []).length, 1);
  assert.match(html, /data-music-dock/);
  assert.match(html, /data-music-summary/);
  assert.match(html, /正在播放[\s\S]*data-music-title[\s\S]*music-summary-controls/);
  assert.doesNotMatch(html, /autoplay/);
  assert.match(html, /href="\/css\/personal-music\.css"/);
  assert.match(html, /src="\/js\/personal-music\.js"/);
});

test('pairs the homepage music summary with random walk and exposes dock restore states', () => {
  const html = renderHome(model);

  assert.match(html, /class="music-wander-pair"[\s\S]*data-music-summary[\s\S]*wander-object/);
  assert.match(html, /data-music-action="restore"/);
  assert.match(html, />QQ音乐<[\s\S]*>可播放精选<[\s\S]*>轻音乐</);
  assert.match(html, /role="tab"[^>]+aria-selected="true"/);
  assert.match(html, /role="tabpanel"/);
});

test('renders accessible previous, play and next music controls', () => {
  const html = renderHome(model);

  assert.match(html, /data-music-action="previous"[^>]+aria-label="上一首"/);
  assert.match(html, /data-music-action="toggle"[^>]+aria-label="播放音乐"/);
  assert.match(html, /data-music-action="next"[^>]+aria-label="下一首"/);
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

test('renders keyboard-accessible scene detail and download affordances', () => {
  const html = renderHome(model);
  assert.match(html, /data-scene-image-link[^>]+href="\/scene\/"[^>]+aria-label="查看今日一景详情"/);
  assert.match(html, /class="scene-download-link"[\s\S]*ph-download-simple/);
  assert.match(html, /class="scene-image"[^>]+data-scene-image/);
});

test('renders bounded five-day scene navigation and atomic scene fields', () => {
  const html = renderHome(model);

  assert.match(html, /data-scene-action="previous"[^>]+aria-label="上一张图片"/);
  assert.match(html, /data-scene-action="next"[^>]+aria-label="下一张图片"/);
  assert.match(html, /data-scene-position[^>]*>1 \/ 5</);
  assert.match(html, /data-scene-date/);
  assert.match(html, /data-scene-status[^>]+aria-live="polite"/);
  assert.match(html, /data-scene-image-link[^>]+aria-label="查看今日一景详情"[\s\S]*data-scene-image/);
  assert.match(html, /class="scene-download-link"[^>]+data-scene-download[^>]+href="\/api\/daily-scene\/download"/);
});

test('renders the confirmed circular tools portal as one link with three labels', () => {
  const html = renderHome(model);
  const portal = html.match(/<a class="tools-portal desktop-object" href="\/tools\/"[^>]*>[\s\S]*?<\/a>/)?.[0] || '';
  assert.match(portal, /工具箱[\s\S]*文件转换[\s\S]*日期计算[\s\S]*汇率换算/);
  assert.equal((html.match(/class="tools-portal desktop-object"/g) || []).length, 1);
  assert.doesNotMatch(portal, /<form/);
});

test('renders the confirmed upper pair and lower row in semantic order', () => {
  const html = renderHome(model);
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));

  const scene = main.indexOf('today-scene');
  const identity = main.indexOf('identity-object');
  const latest = main.indexOf('latest-article');
  const projects = main.indexOf('项目与实验');
  const tools = main.indexOf('tools-portal');
  const calendar = main.indexOf('CALENDAR');
  const moments = main.indexOf('查看片刻');
  const media = main.indexOf('music-wander-pair');

  assert.ok(scene < identity && identity < latest && latest < projects);
  assert.ok(projects < tools && tools < calendar && calendar < moments && moments < media);
  assert.ok(main.indexOf('data-music-summary', media) < main.indexOf('随机漫游', media));
});

test('all persistent scene and music controls expose labels and 44px styling hooks', () => {
  const html = renderHome(model);

  for (const label of ['上一首', '播放音乐', '下一首', '上一张图片', '下一张图片', '查看并下载高清图']) {
    assert.match(html, new RegExp(`aria-label="${label}`));
  }
  assert.equal((html.match(/class="music-control-target"/g) || []).length, 6);
});

test('persistent utility and calendar controls keep 44px hit areas at responsive breakpoints', () => {
  assert.match(declarationsFor(desktopCss, '.mobile-header .icon-control'), /width:\s*44px;[\s\S]*height:\s*44px;/);
  assert.match(declarationsFor(desktopCss, '.utility-controls .icon-control'), /width:\s*44px;[\s\S]*height:\s*44px;/);
  assert.match(declarationsFor(desktopCss, '.calendar-control,\n.calendar-today'), /min-width:\s*44px;[\s\S]*min-height:\s*44px;/);
});

test('mobile music dock keeps source tabs and close controls reachable', () => {
  const html = renderHome(model);
  const mobileMusic = musicCss.slice(musicCss.indexOf('@media (max-width: 600px)'));
  assert.match(html, /data-music-action="minimize"[^>]+aria-label="最小化音乐播放器"/);
  assert.match(html, /data-music-action="close"[^>]+aria-label="关闭音乐播放器"/);
  assert.match(mobileMusic, /\.music-dock\s*\{[^}]*grid-template-areas:\s*'sources actions'[\s\S]*'now controls';/);
  assert.match(mobileMusic, /\.music-dock header\s*\{[^}]*display:\s*contents;/);
  assert.match(mobileMusic, /\.music-dock header > span,[\s\S]*\.music-queue\s*\{\s*display:\s*none;/);
  assert.match(mobileMusic, /\.music-dock-actions\s*\{[^}]*grid-area:\s*actions;/);
  assert.match(mobileMusic, /\.music-source-tabs\s*\{[^}]*grid-area:\s*sources;/);
  assert.doesNotMatch(mobileMusic, /\.music-dock header,[\s\S]*\.music-queue\s*\{\s*display:\s*none;/);
  assert.match(mobileMusic, /\.music-dock\.is-minimized > :not\(\.music-restore\)\s*\{\s*display:\s*none;/);
  assert.match(mobileMusic, /\.music-dock\.is-minimized \.music-restore\s*\{[^}]*width:\s*52px;[^}]*height:\s*52px;/);
});

test('desktop and mobile pages reserve the expanded dock height below content', () => {
  const desktopDock = declarationsFor(musicCss, '.music-dock');
  assert.match(declarationsFor(musicCss, 'html[data-personal-desktop] body,\nhtml[data-personal-inner] body'), /padding-bottom:\s*calc\(156px \+ env\(safe-area-inset-bottom\)\);/);
  assert.match(desktopDock, /bottom:\s*max\(18px, env\(safe-area-inset-bottom\)\);/);
  assert.match(musicCss, /@media \(min-width:\s*1280px\)[\s\S]*\.music-dock\s*\{[\s\S]*grid-template-columns:\s*minmax\(110px, auto\) minmax\(230px, 280px\) minmax\(210px, 1fr\) auto auto minmax\(220px, 300px\);[\s\S]*height:\s*112px;/);
  assert.match(musicCss, /@media \(min-width:\s*1280px\)[\s\S]*\.music-source-tabs\s*\{[^}]*flex-wrap:\s*nowrap;/);
  assert.match(musicCss, /@media \(min-width:\s*1280px\)[\s\S]*\.music-queue\s*\{[\s\S]*max-height:\s*82px;/);
  assert.match(musicCss, /@media \(max-width:\s*600px\)[\s\S]*html\[data-personal-desktop\] body,[\s\S]*padding-bottom:\s*calc\(116px \+ env\(safe-area-inset-bottom\)\);/);
});

test('reduced motion neutralizes interactive translations without overriding scene centering', () => {
  const desktopFallback = reducedMotionBlock(desktopCss);
  const musicFallback = reducedMotionBlock(musicCss);

  for (const selector of ['.today-scene:hover', '.icon-control:hover', '.scene-download-link,', '.identity-more,', '.identity-link:focus-visible', '.calendar-today:focus-visible']) {
    assert.ok(desktopFallback.includes(selector), `missing reduced-motion fallback for ${selector}`);
  }
  assert.match(desktopFallback, /transform:\s*none\s*!important;/);
  assert.match(musicFallback, /\.music-dock button:hover,[\s\S]*\.music-summary-controls button:focus-visible[\s\S]*transform:\s*none\s*!important;/);
  assert.doesNotMatch(desktopFallback, /\.scene-nav-button|\.scene-status/);
});
