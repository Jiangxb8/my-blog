'use strict';

const { renderMusicDock, renderMusicSummary } = require('./personal-music-template');

const ROUTE_DEFAULTS = {
  writing: '/writing/',
  projects: '/projects/',
  moments: '/moments/',
  recommendations: '/recommendations/',
  links: '/links/',
  tools: '/tools/',
  about: '/about/'
};

const NAV_ITEMS = [
  ['writing', '近期文章', 'notebook'],
  ['projects', '我的项目', 'squares-four'],
  ['moments', '片刻', 'camera'],
  ['recommendations', '推荐与收藏', 'star'],
  ['links', '友链', 'link'],
  ['about', '关于网站', 'user']
];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(value, fallback = '/') {
  const url = String(value || '').trim();
  if (/^(?:\/|https:\/\/|mailto:)/i.test(url) && !/^\/\//.test(url)) return url;
  return fallback;
}

function jsonForHtml(value) {
  return JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('>', '\\u003e')
    .replaceAll('&', '\\u0026');
}

function icon(name, extraClass = '') {
  return `<i class="ph ph-${escapeHtml(name)}${extraClass ? ` ${escapeHtml(extraClass)}` : ''}" aria-hidden="true"></i>`;
}

function renderNavigation(routes) {
  return NAV_ITEMS.map(([key, label, iconName], index) => {
    const current = index === 0 ? ' aria-current="page"' : '';
    return `<a class="sidebar-nav-link${index === 0 ? ' is-current' : ''}" href="${escapeHtml(safeUrl(routes[key]))}"${current}>${icon(iconName)}<span>${label}</span></a>`;
  }).join('');
}

function renderSocialLink(link) {
  const label = escapeHtml(link.label);
  const iconName = link.icon || 'link';
  const safeHref = safeUrl(link.url, '');
  if (!link.enabled || !safeHref) {
    return `<span class="social-link is-disabled" aria-disabled="true" title="链接待补充">${icon(iconName)}<span>${label}</span></span>`;
  }

  const external = /^https:\/\//i.test(safeHref);
  return `<a class="social-link" href="${escapeHtml(safeHref)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(iconName)}<span>${label}</span></a>`;
}

function renderSiteStats() {
  return `<section class="site-stats" aria-labelledby="site-stats-title">
    <div class="stats-heading"><p class="sidebar-label" id="site-stats-title">站点数据</p><span class="stats-mode" aria-live="polite">正在读取</span></div>
    <div class="stats-grid">
      <span class="stat-item">${icon('eye')}<span>访问</span><strong data-stat="views">—</strong></span>
      <button class="stat-item site-like-toggle" type="button" aria-label="为网站点赞" aria-pressed="false">${icon('heart')}<span>点赞</span><strong data-stat="likes">—</strong></button>
    </div>
  </section>`;
}

function renderCalendar() {
  return `<section class="calendar-card desktop-object" aria-labelledby="calendar-title">
    <header>
      <span class="calendar-kicker">日历</span>
      <div class="calendar-controls">
        <button class="calendar-control calendar-previous" type="button" aria-label="上一个月">${icon('caret-left')}</button>
        <button class="calendar-today" type="button">回到今天</button>
        <button class="calendar-control calendar-next" type="button" aria-label="下一个月">${icon('caret-right')}</button>
      </div>
    </header>
    <strong id="calendar-title" data-calendar-label>2026年8月14日 星期五</strong>
    <div class="calendar-weekdays" aria-hidden="true"><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span></div>
    <div class="calendar-grid" data-calendar-grid aria-label="本月日历"></div>
  </section>`;
}

function renderProjects(projects, routes) {
  if (!projects.length) return '';
  const items = projects.slice(0, 2).map(project => `<a class="project-link" href="${escapeHtml(safeUrl(project.href, routes.projects))}" aria-label="${escapeHtml(project.name)}">
    <img src="${escapeHtml(safeUrl(project.image))}" alt="" width="86" height="86" loading="lazy">
    <span>${escapeHtml(project.name)}</span>
  </a>`).join('');

  return `<section class="projects-card desktop-object" aria-labelledby="projects-title">
    <h2 id="projects-title">项目与实验</h2>
    <a class="card-chevron" href="${escapeHtml(safeUrl(routes.projects))}" aria-label="查看全部项目">${icon('caret-right')}</a>
    <div class="project-links">${items}</div>
  </section>`;
}

function renderToolsPortal(routes) {
  return `<a class="tools-portal desktop-object" href="${escapeHtml(safeUrl(routes.tools))}" aria-label="打开工具箱：文件转换、日期计算、汇率换算">
    <strong>工具箱</strong>
    <span class="tools-portal-items"><span>${icon('file-arrow-down')}<small>文件转换</small></span><span>${icon('calendar-blank')}<small>日期计算</small></span><span>${icon('currency-circle-dollar')}<small>汇率换算</small></span></span>
  </a>`;
}

function renderMoments(moments, routes) {
  if (!moments.length) return '';
  const items = moments.slice(0, 2).map((moment, index) => `<img class="moment-photo moment-photo-${index + 1}" src="${escapeHtml(safeUrl(moment.src))}" alt="${escapeHtml(moment.alt)}" width="180" height="220" loading="lazy">`).join('');

  return `<a class="moments-object desktop-object" href="${escapeHtml(safeUrl(routes.moments))}" aria-label="查看片刻">
    <span class="moments-head"><span class="moments-title">片刻</span><span class="card-chevron" aria-hidden="true">${icon('caret-right')}</span></span>
    <span class="moment-stack">${items}</span>
    <span class="moments-caption">没有片刻，也是一种片刻。</span>
  </a>`;
}

function renderLatest(latest, routes) {
  if (!latest) {
    return `<a class="latest-article desktop-object is-empty" href="${escapeHtml(safeUrl(routes.writing))}"><span class="eyebrow">最新文章</span><h2>新的记录正在路上</h2></a>`;
  }

  return `<article class="latest-article desktop-object">
    <a class="latest-link" href="${escapeHtml(safeUrl(latest.path))}" aria-label="阅读：${escapeHtml(latest.title)}">
      <span class="latest-copy"><span class="eyebrow">最新文章</span><span class="article-category">${escapeHtml(latest.category)}</span><h2>${escapeHtml(latest.title)}</h2><time datetime="${escapeHtml(latest.date.replaceAll('.', '-'))}">${escapeHtml(latest.date)}</time><span class="latest-chevron" aria-hidden="true">${icon('caret-right')}</span></span>
      <img class="article-cover" src="${escapeHtml(safeUrl(latest.cover, '/img/personal-desktop/article-pen.webp'))}" alt="" width="720" height="460">
    </a>
  </article>`;
}

function renderHome(model) {
  const site = model.site || {};
  const identity = model.identity || {};
  const routes = { ...ROUTE_DEFAULTS, ...(model.routes || {}) };
  const social = Array.isArray(model.social) ? model.social : [];
  const scenes = Array.isArray(model.scenes) && model.scenes.length
    ? model.scenes
    : [{ src: '/img/personal-desktop/today-scene.webp', alt: '山间的一景' }];
  const projects = Array.isArray(model.projects) ? model.projects : [];
  const moments = Array.isArray(model.moments) ? model.moments : [];
  const articlePaths = Array.isArray(model.articlePaths) ? model.articlePaths : [];
  const scene = scenes[0];
  const title = escapeHtml(site.title || identity.name || 'Uriosh');
  const description = escapeHtml(identity.summary || '记录研究、构建与生活。');
  const runtimeData = jsonForHtml({ scenes, articlePaths, music: model.music || null });

  return `<!doctype html>
<html lang="zh-CN" data-personal-desktop data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#eef3f2">
  <meta name="description" content="${description}">
  <title>${title} · 记录研究、构建与生活</title>
  <link rel="canonical" href="${escapeHtml(safeUrl(site.url, 'https://uriosh.com'))}/">
  <link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/vendor/phosphor/regular/style.css">
  <link rel="stylesheet" href="/css/personal-desktop.css">
  <link rel="stylesheet" href="/css/personal-music.css">
  <script src="/js/personal-desktop-core.js" defer></script>
  <script src="/js/personal-music-core.js" defer></script>
  <script src="/js/personal-music.js" defer></script>
  <script src="/js/personal-desktop.js" defer></script>
</head>
<body>
  <div class="personal-desktop">
    <div class="ambient-light" aria-hidden="true"></div>
    <header class="mobile-header">
      <a class="mobile-brand" href="/" aria-label="Uriosh 首页"><img src="/img/personal-desktop/avatar-uriosh.webp" alt="" width="44" height="44"><span>${escapeHtml(identity.name)}</span></a>
      <button class="mobile-menu-toggle icon-control" type="button" aria-controls="desktop-sidebar" aria-expanded="false" aria-label="打开导航">${icon('list')}</button>
    </header>

    <aside class="desktop-sidebar" id="desktop-sidebar">
      <div class="sidebar-profile">
        <img src="/img/personal-desktop/avatar-uriosh.webp" alt="" width="64" height="64">
        <div><a href="/">${escapeHtml(identity.name)}</a><span><i aria-hidden="true"></i>${escapeHtml(identity.status)}</span></div>
      </div>
      <div class="sidebar-section">
        <p class="sidebar-label">探索</p>
        <nav class="sidebar-nav" aria-label="主要导航">${renderNavigation(routes)}</nav>
      </div>
      <div class="sidebar-section sidebar-find">
        <p class="sidebar-label">连接</p>
        <div class="social-grid">${social.map(renderSocialLink).join('')}</div>
      </div>
      ${renderSiteStats()}
    </aside>

    <main class="desktop-canvas${model.music ? ' has-music' : ' without-music'}">
      <div class="utility-controls">
        <button class="icon-control search-open" type="button" aria-label="搜索文章" aria-haspopup="dialog" aria-controls="home-search">${icon('magnifying-glass')}</button>
        <button class="icon-control theme-toggle" type="button" aria-label="切换深色模式">${icon('sun')}</button>
      </div>

      <section class="today-scene desktop-object" aria-labelledby="today-label">
        <div class="scene-backdrop" aria-hidden="true"></div>
        <svg class="scene-blob-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="scene-blob" clipPathUnits="objectBoundingBox">
              <path d="M0.045,0.46 C0.062,0.367 0.174,0.116 0.235,0.07 C0.296,0.024 0.426,0.115 0.5,0.115 C0.574,0.115 0.729,0.027 0.79,0.07 C0.851,0.113 0.963,0.339 0.958,0.44 C0.953,0.541 0.825,0.761 0.755,0.83 C0.685,0.899 0.517,0.963 0.43,0.955 C0.343,0.947 0.156,0.836 0.105,0.77 C0.054,0.704 0.028,0.553 0.045,0.46 Z"/>
            </clipPath>
          </defs>
        </svg>
        <div class="scene-frame" aria-busy="true">
          <a class="scene-image-link" data-scene-image-link href="/scene/" aria-label="查看今日一景详情"><img class="scene-image" data-scene-image src="${escapeHtml(safeUrl(scene.src))}" alt="${escapeHtml(scene.alt)}" width="800" height="470"></a>
        </div>
        <span class="scene-label" id="today-label">今日一景<time class="scene-date visually-hidden" data-scene-date>08.12</time></span>
        <button class="scene-nav-button scene-nav-previous" type="button" data-scene-action="previous" aria-label="上一张图片">${icon('caret-left')}</button>
        <button class="scene-nav-button scene-nav-next" type="button" data-scene-action="next" aria-label="下一张图片" disabled>${icon('caret-right')}</button>
        <span class="scene-position" data-scene-position>1 / 5</span>
        <span class="scene-status" data-scene-status role="status" aria-live="polite" hidden></span>
        <a class="scene-download-link" data-scene-download href="/api/daily-scene/download" aria-label="查看并下载高清图" title="查看并下载高清图">
          ${icon('download-simple')}
          <span>下载高清图</span>
        </a>
      </section>

      <section class="identity-object desktop-object" aria-labelledby="identity-heading">
        <a class="identity-link" href="${escapeHtml(safeUrl(routes.about))}" aria-label="了解 Uriosh">
          <span class="identity-avatar-frame"><img class="identity-avatar" src="/img/personal-desktop/avatar-uriosh.webp" alt="" width="180" height="180"></span>
          <span class="identity-note"><h1 id="identity-heading">${escapeHtml(identity.heading)}</h1><p>${escapeHtml(identity.summary)}</p></span>
          <span class="identity-chevron" aria-hidden="true">${icon('caret-right')}</span>
        </a>
      </section>

      ${renderLatest(model.latest, routes)}
      ${renderProjects(projects, routes)}
      ${renderToolsPortal(routes)}
      ${renderCalendar()}
      ${renderMoments(moments, routes)}
      <div class="music-wander-pair">
        ${renderMusicSummary(model.music)}
        <section class="wander-object desktop-object">
          <button class="wander-button" type="button"${articlePaths.length ? '' : ' disabled'} aria-label="随机阅读一篇文章">
            <img src="/img/personal-desktop/compass.webp" alt="" width="220" height="220" loading="lazy">
          </button>
          <span class="wander-label">随机漫游</span>
        </section>
      </div>
    </main>
  </div>

  ${renderMusicDock(model.music)}

  <dialog class="home-search" id="home-search">
    <form method="dialog" class="search-panel">
      <header><div><span class="eyebrow">站内搜索</span><h2>找一篇记录</h2></div><button class="icon-control search-close" value="close" aria-label="关闭搜索">${icon('x')}</button></header>
      <label class="search-field">${icon('magnifying-glass')}<input type="search" name="query" autocomplete="off" placeholder="输入标题或关键词" aria-label="搜索关键词"></label>
      <div class="search-results" role="status" aria-live="polite"><p>输入关键词开始搜索。</p></div>
    </form>
  </dialog>
  <script type="application/json" id="personal-desktop-data">${runtimeData}</script>
</body>
</html>`;
}

module.exports = {
  renderHome,
  escapeHtml
};
