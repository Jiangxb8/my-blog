'use strict';

const ROUTE_DEFAULTS = {
  writing: '/writing/',
  projects: '/projects/',
  moments: '/moments/',
  recommendations: '/recommendations/',
  links: '/links/',
  about: '/about/'
};

const NAV_ITEMS = [
  ['writing', '近期文章', 'notebook'],
  ['projects', '我的项目', 'squares-four'],
  ['moments', '片刻', 'camera'],
  ['recommendations', '推荐分享', 'star'],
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

function renderMusic(music) {
  if (!music) return '';
  const playlistId = String(music.playlistId || '').replace(/\D/g, '');
  const apiUrl = `/api/music/playlist?id=${encodeURIComponent(playlistId)}`;
  const fallbackApiUrl = `https://api.injahow.cn/meting/?server=tencent&type=playlist&id=${encodeURIComponent(playlistId)}`;
  return `<section class="music-capsule" aria-label="QQ 音乐歌单" data-provider="${escapeHtml(music.provider)}" data-playlist-id="${escapeHtml(playlistId)}" data-playlist-api="${escapeHtml(apiUrl)}" data-playlist-fallback-api="${escapeHtml(fallbackApiUrl)}">
    <img class="music-cover" src="${escapeHtml(safeUrl(music.cover))}" alt="" width="72" height="72">
    <div class="music-copy">
      <span class="music-kicker">QQ 音乐</span>
      <strong data-music-title>${escapeHtml(music.songTitle || music.title)}</strong>
      <span data-music-artist>${escapeHtml(music.artist)}</span>
      <span class="music-status" aria-live="polite">点击播放</span>
      <span class="music-progress" aria-hidden="true"><i></i></span>
      <a class="music-fallback" href="${escapeHtml(safeUrl(music.shareUrl))}" target="_blank" rel="noopener noreferrer">QQ 歌单${icon('arrow-up-right')}</a>
    </div>
    <div class="music-controls" aria-label="音乐播放控制">
      <button class="music-control music-previous" type="button" aria-label="上一首" disabled>${icon('skip-back')}</button>
      <button class="round-control music-toggle" type="button" aria-label="播放音乐">${icon('play')}</button>
      <button class="music-control music-next" type="button" aria-label="下一首" disabled>${icon('skip-forward')}</button>
    </div>
    <audio class="music-audio" preload="none"></audio>
  </section>`;
}

function renderSiteStats() {
  return `<section class="site-stats" aria-labelledby="site-stats-title">
    <div class="stats-heading"><p class="sidebar-label" id="site-stats-title">SITE DATA</p><span class="stats-mode" aria-live="polite">正在读取</span></div>
    <div class="stats-grid">
      <span class="stat-item">${icon('eye')}<span>访问</span><strong data-stat="views">—</strong></span>
      <button class="stat-item site-like-toggle" type="button" aria-label="为网站点赞" aria-pressed="false">${icon('heart')}<span>点赞</span><strong data-stat="likes">—</strong></button>
    </div>
  </section>`;
}

function renderCalendar() {
  return `<section class="calendar-card desktop-object" aria-labelledby="calendar-title">
    <header>
      <span class="calendar-kicker">CALENDAR</span>
      <div class="calendar-controls">
        <button class="calendar-control calendar-previous" type="button" aria-label="上一个月">${icon('caret-left')}</button>
        <button class="calendar-today" type="button">回到今天</button>
        <button class="calendar-control calendar-next" type="button" aria-label="下一个月">${icon('caret-right')}</button>
      </div>
    </header>
    <strong id="calendar-title" data-calendar-label>2026/8/12 WED</strong>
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
    <div class="project-links">${items}</div>
  </section>`;
}

function renderMoments(moments, routes) {
  if (!moments.length) return '';
  const items = moments.slice(0, 2).map((moment, index) => `<img class="moment-photo moment-photo-${index + 1}" src="${escapeHtml(safeUrl(moment.src))}" alt="${escapeHtml(moment.alt)}" width="180" height="220" loading="lazy">`).join('');

  return `<a class="moments-object desktop-object" href="${escapeHtml(safeUrl(routes.moments))}" aria-label="查看片刻">
    <span class="object-label">片刻</span>
    <span class="moment-stack">${items}</span>
  </a>`;
}

function renderLatest(latest, routes) {
  if (!latest) {
    return `<a class="latest-article desktop-object is-empty" href="${escapeHtml(safeUrl(routes.writing))}"><span class="eyebrow">最新文章</span><h2>新的记录正在路上</h2></a>`;
  }

  return `<article class="latest-article desktop-object">
    <a class="latest-link" href="${escapeHtml(safeUrl(latest.path))}" aria-label="阅读：${escapeHtml(latest.title)}">
      <span class="latest-copy"><span class="eyebrow">最新文章</span><span class="article-category">${escapeHtml(latest.category)}</span><h2>${escapeHtml(latest.title)}</h2><time datetime="${escapeHtml(latest.date.replaceAll('.', '-'))}">${escapeHtml(latest.date)}</time></span>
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
  const runtimeData = jsonForHtml({ scenes, articlePaths });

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
  <script src="/js/personal-desktop-core.js" defer></script>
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
        <p class="sidebar-label">EXPLORE</p>
        <nav class="sidebar-nav" aria-label="主要导航">${renderNavigation(routes)}</nav>
      </div>
      <div class="sidebar-section sidebar-find">
        <p class="sidebar-label">FIND ME</p>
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
        <div class="scene-frame">
          <span class="scene-label" id="today-label">今日一景 · <time class="scene-date">08.12</time></span>
          <img class="scene-image" data-scene-image src="${escapeHtml(safeUrl(scene.src))}" alt="${escapeHtml(scene.alt)}" width="800" height="470">
          <a class="scene-detail-link" href="/scene/" aria-label="查看并下载高清图" title="查看并下载高清图">
            ${icon('download-simple')}
            <span>高清查看</span>
          </a>
        </div>
      </section>

      ${renderMusic(model.music)}

      <section class="wander-object desktop-object">
        <span class="wander-label">随机漫游</span>
        <button class="wander-button" type="button"${articlePaths.length ? '' : ' disabled'} aria-label="随机阅读一篇文章">
          <img src="/img/personal-desktop/compass.webp" alt="" width="220" height="220" loading="lazy">
        </button>
      </section>

      <section class="identity-object desktop-object" aria-labelledby="identity-heading">
        <a class="identity-link" href="${escapeHtml(safeUrl(routes.about))}" aria-label="了解 Uriosh">
          <span class="identity-avatar-frame"><img class="identity-avatar" src="/img/personal-desktop/avatar-uriosh.webp" alt="" width="180" height="180"></span>
          <span class="identity-note"><h1 id="identity-heading">${escapeHtml(identity.heading)}</h1><p>${escapeHtml(identity.summary)}</p><span class="identity-more">了解更多${icon('arrow-right')}</span></span>
        </a>
      </section>

      ${renderLatest(model.latest, routes)}
      ${renderProjects(projects, routes)}
      ${renderCalendar()}
      ${renderMoments(moments, routes)}
    </main>
  </div>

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
