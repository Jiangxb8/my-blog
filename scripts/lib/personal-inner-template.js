'use strict';

const { renderMusicDock } = require('./personal-music-template');

const ROUTES = {
  writing: '/writing/',
  projects: '/projects/',
  moments: '/moments/',
  recommendations: '/recommendations/',
  links: '/links/',
  tools: '/tools/',
  about: '/about/',
  scene: '/scene/'
};

const NAV = [
  ['writing', '文章', 'notebook'],
  ['projects', '项目', 'squares-four'],
  ['moments', '片刻', 'camera'],
  ['recommendations', '推荐', 'star'],
  ['links', '友链', 'link'],
  ['tools', '工具箱', 'toolbox'],
  ['about', '关于', 'user']
];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeUrl(value, fallback = '') {
  const url = String(value || '').trim();
  if (/^(?:\/|https:\/\/|mailto:)/i.test(url) && !/^\/\//.test(url)) return url;
  return fallback;
}

function icon(name) {
  return `<i class="ph ph-${escapeHtml(name)}" aria-hidden="true"></i>`;
}

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value.toArray === 'function') return value.toArray();
  if (Array.isArray(value.data)) return value.data;
  return [];
}

function encodePath(path) {
  return `/${String(path || '').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean).map(segment => {
    try { return encodeURIComponent(decodeURIComponent(segment)); } catch (_error) { return encodeURIComponent(segment); }
  }).join('/')}/`;
}

function plainText(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function normalizeInnerPost(post = {}) {
  const date = post.date instanceof Date ? post.date : new Date(post.date || 0);
  const categories = toArray(post.categories);
  const tags = toArray(post.tags);
  return {
    title: String(post.title || '未命名文章'),
    path: encodePath(post.path),
    date,
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    category: String(categories[0]?.name || '记录'),
    tags: tags.map(tag => String(tag.name || '')).filter(Boolean),
    excerpt: plainText(post.excerpt || post.content).slice(0, 96)
  };
}

function renderNav(route, routes) {
  const items = NAV.map(([key, label, iconName]) => `<a href="${escapeHtml(routes[key])}" aria-label="${label}"${route === key ? ' aria-current="page"' : ''}>${icon(iconName)}<span>${label}</span></a>`).join('');
  return `<header class="inner-floating-nav">
    <a class="inner-brand" href="/" aria-label="Uriosh 首页"><img src="/img/personal-desktop/avatar-uriosh.webp" alt="" width="44" height="44"><span>Uriosh</span></a>
    <nav aria-label="主要导航">${items}</nav>
    <div class="inner-utilities"><button class="inner-search-open" type="button" aria-label="搜索文章" aria-controls="inner-search">${icon('magnifying-glass')}</button><button class="inner-theme-toggle" type="button" aria-label="切换深色模式">${icon('sun')}</button><button class="inner-menu-toggle" type="button" aria-label="打开导航" aria-expanded="false">${icon('list')}</button></div>
  </header>`;
}

function renderSocial(social) {
  return `<div class="inner-social">${toArray(social).map(link => {
    const href = safeUrl(link.url);
    if (!href) return '';
    const external = /^https:\/\//.test(href);
    return `<a href="${escapeHtml(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${icon(link.icon || 'link')}<span>${escapeHtml(link.label)}</span></a>`;
  }).join('')}</div>`;
}

function renderWriting(posts) {
  const sorted = [...posts].sort((left, right) => right.date - left.date);
  const groups = new Map();
  sorted.forEach(post => {
    const key = `${post.year}.${String(post.month).padStart(2, '0')}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(post);
  });
  const monthView = [...groups].map(([label, items]) => `<section class="writing-group"><header><h2>${escapeHtml(label)}</h2><span>${items.length} 篇文章</span></header>${items.map(post => `<a class="writing-row" href="${escapeHtml(post.path)}"><time>${String(post.month).padStart(2, '0')}-${String(post.day).padStart(2, '0')}</time><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.category)}</span><small>${post.tags.map(tag => `#${escapeHtml(tag)}`).join(' ')}</small></a>`).join('')}</section>`).join('');
  const yearView = [...new Set(sorted.map(post => post.year))].map(year => `<section class="writing-group"><header><h2>${year}</h2><span>${sorted.filter(post => post.year === year).length} 篇文章</span></header>${sorted.filter(post => post.year === year).map(post => `<a class="writing-row" href="${escapeHtml(post.path)}"><time>${String(post.month).padStart(2, '0')}-${String(post.day).padStart(2, '0')}</time><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.category)}</span></a>`).join('')}</section>`).join('');
  const categories = [...new Set(sorted.map(post => post.category))].map(category => `<section class="writing-group"><header><h2>${escapeHtml(category)}</h2><span>${sorted.filter(post => post.category === category).length} 篇文章</span></header>${sorted.filter(post => post.category === category).map(post => `<a class="writing-row" href="${escapeHtml(post.path)}"><time>${String(post.month).padStart(2, '0')}-${String(post.day).padStart(2, '0')}</time><strong>${escapeHtml(post.title)}</strong><small>${post.tags.map(tag => `#${escapeHtml(tag)}`).join(' ')}</small></a>`).join('')}</section>`).join('');
  return `<div class="writing-tabs" role="tablist" aria-label="文章视图"><button type="button" data-writing-tab="month" aria-selected="true">月</button><button type="button" data-writing-tab="year" aria-selected="false">年</button><button type="button" data-writing-tab="category" aria-selected="false">分类</button></div>
    <div class="writing-view is-active" data-writing-view="month">${monthView || '<p class="empty-note">新的记录正在路上。</p>'}</div>
    <div class="writing-view" data-writing-view="year">${yearView}</div>
    <div class="writing-view" data-writing-view="category">${categories}</div>`;
}

function renderAbout(page, social) {
  return `<div class="about-grid">${toArray(page.sections).map((section, index) => `<section class="about-card about-card-${index + 1}"><span>${String(index + 1).padStart(2, '0')}</span><h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.body)}</p></section>`).join('')}</div>${renderSocial(social)}`;
}

function renderProjects(page) {
  return `<div class="project-grid">${toArray(page.items).map(item => `<article class="inner-project-card" id="${escapeHtml(item.id)}"><img src="${escapeHtml(safeUrl(item.image))}" alt="" width="160" height="160"><div><span class="inner-kicker">PROJECT</span><h2>${escapeHtml(item.title)}</h2><p>${escapeHtml(item.description)}</p></div></article>`).join('')}</div>`;
}

function renderMoments(page) {
  return `<div class="moment-gallery">${toArray(page.items).map((item, index) => `<figure class="moment-card moment-card-${index + 1}"><img src="${escapeHtml(safeUrl(item.image))}" alt="${escapeHtml(item.title)}"><figcaption><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.description)}</span></figcaption></figure>`).join('')}</div>`;
}

function renderRecommendations(page) {
  return `<div class="recommendation-groups">${toArray(page.groups).map(group => `<section><h2>${escapeHtml(group.title)}</h2><div>${toArray(group.items).map(item => {
    const href = safeUrl(item.url);
    return href ? `<a class="recommendation-card" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.description)}</span>${icon('arrow-up-right')}</a>` : '';
  }).join('')}</div></section>`).join('')}</div>`;
}

function renderLinks(page, links) {
  return `<div class="friend-grid">${toArray(links).map(link => {
    const href = safeUrl(link.url || link.link);
    if (!href) return '';
    const avatar = safeUrl(link.avatar);
    return `<a class="friend-card" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${avatar ? `<img src="${escapeHtml(avatar)}" alt="" width="64" height="64">` : ''}<div><strong>${escapeHtml(link.title || link.name)}</strong><span>${escapeHtml(link.description || link.descr)}</span><small>${escapeHtml(href)}</small></div></a>`;
  }).join('')}</div>`;
}

function renderScene() {
  return `<section class="scene-gallery" data-scene-gallery aria-busy="true">
    <div class="scene-gallery-status" role="status" aria-live="polite">正在获取今日图片</div>
    <div class="scene-gallery-eyebrow" data-scene-eyebrow><time data-scene-date></time><span>WIKIMEDIA COMMONS · PICTURE OF THE DAY</span></div>
    <figure class="scene-gallery-figure">
      <img data-scene-full src="/img/personal-desktop/today-scene.webp" alt="雾色山湖与松林" width="1600" height="1000">
      <button class="scene-gallery-nav scene-gallery-previous" type="button" data-scene-action="previous" aria-label="上一张图片">${icon('caret-left')}</button>
      <button class="scene-gallery-nav scene-gallery-next" type="button" data-scene-action="next" aria-label="下一张图片" disabled>${icon('caret-right')}</button>
      <span class="scene-gallery-position" data-scene-position>1 / 5</span>
    </figure>
    <div class="scene-gallery-meta">
      <div class="scene-gallery-copy">
        <h2 data-scene-title>今日一景</h2>
        <p data-scene-description>正在读取图片说明。</p>
        <dl><div><dt>作者</dt><dd data-scene-artist>—</dd></div><div><dt>许可</dt><dd><a data-scene-license>—</a></dd></div><div><dt>尺寸</dt><dd data-scene-dimensions>—</dd></div></dl>
      </div>
      <div class="scene-gallery-actions">
        <a class="scene-download" data-scene-download href="/api/daily-scene/download">${icon('download-simple')}<span>下载高清原图</span></a>
        <a class="scene-source" data-scene-source hidden target="_blank" rel="noopener noreferrer">${icon('arrow-up-right')}<span>查看 Wikimedia 来源</span></a>
      </div>
    </div>
  </section>`;
}

const CURRENCIES = ['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'HKD', 'SGD', 'AUD', 'CAD', 'CHF'];

function renderCurrencyOptions(selected) {
  return CURRENCIES.map(currency => `<option value="${currency}"${currency === selected ? ' selected' : ''}>${currency}</option>`).join('');
}

function renderTools() {
  return `<section class="tools-workspace" data-tools-workspace>
    <div class="tools-picker" role="tablist" aria-label="选择工具">
      <button type="button" role="tab" data-tool-select="convert" aria-selected="true" aria-controls="tool-panel-convert">${icon('file-arrow-down')}<span>文件转换</span></button>
      <button type="button" role="tab" data-tool-select="date" aria-selected="false" aria-controls="tool-panel-date" tabindex="-1">${icon('calendar-blank')}<span>日期计算</span></button>
      <button type="button" role="tab" data-tool-select="currency" aria-selected="false" aria-controls="tool-panel-currency" tabindex="-1">${icon('currency-circle-dollar')}<span>汇率换算</span></button>
    </div>
    <div class="tools-surface">
      <section id="tool-panel-convert" class="tool-panel" role="tabpanel" data-tool-panel="convert">
        <header><span class="inner-kicker">LOCAL IMAGE</span><h2>图片格式转换</h2><p>PNG、JPEG 与 WebP 互转，文件仅在本机处理，不会上传服务器。</p></header>
        <div class="tool-fields">
          <label class="tool-file"><span>选择图片（最大 20 MB）</span><input type="file" accept="image/png,image/jpeg,image/webp" data-convert-file></label>
          <label><span>输出格式</span><select data-convert-format><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label>
          <label data-convert-quality-field><span>质量</span><input type="range" min="0.1" max="1" step="0.01" value="0.82" data-convert-quality></label>
        </div>
        <div class="tool-actions"><button type="button" data-convert-submit>开始转换</button><a data-convert-download hidden>下载结果</a></div>
        <p class="tool-status" data-convert-status role="status" aria-live="polite">仅在本机处理</p><canvas data-convert-canvas hidden></canvas>
      </section>
      <section id="tool-panel-date" class="tool-panel" role="tabpanel" data-tool-panel="date" hidden>
        <header><span class="inner-kicker">UTC CALENDAR</span><h2>日期计算</h2><p>按自然日计算，不受夏令时影响；默认不含起始日、包含目标日。</p></header>
        <label><span>计算方式</span><select data-date-mode><option value="difference">两个日期相差天数</option><option value="shift">日期加减天数</option></select></label>
        <div class="tool-fields" data-date-difference-panel><label><span>起始日期</span><input type="date" data-date-start></label><label><span>目标日期</span><input type="date" data-date-end></label><label class="tool-check"><input type="checkbox" data-date-include-start><span>包含起始日</span></label><label class="tool-check"><input type="checkbox" data-date-include-end checked><span>包含目标日</span></label></div>
        <div class="tool-fields" data-date-shift-panel hidden><label><span>基准日期</span><input type="date" data-date-shift-base></label><label><span>方向</span><select data-date-shift-direction><option value="add">加</option><option value="subtract">减</option></select></label><label><span>整数天数</span><input type="number" min="0" step="1" value="1" data-date-shift-days></label></div>
        <div class="tool-actions"><button type="button" data-date-submit>计算</button></div><strong class="tool-result" data-date-result aria-live="polite"></strong><p class="tool-status" data-date-status role="status"></p>
      </section>
      <section id="tool-panel-currency" class="tool-panel" role="tabpanel" data-tool-panel="currency" hidden>
        <header><span class="inner-kicker">REFERENCE RATE</span><h2>汇率换算</h2><p>选择金额与币种，结果来自 Frankfurter 公共汇率数据。</p></header>
        <form class="tool-fields" data-currency-form><label><span>金额</span><input type="number" min="0" step="any" value="100" data-currency-amount></label><label><span>从</span><select data-currency-base>${renderCurrencyOptions('CNY')}</select></label><button type="button" data-currency-swap aria-label="交换基础货币与目标货币">交换</button><label><span>换算为</span><select data-currency-quote>${renderCurrencyOptions('USD')}</select></label><button type="submit" data-currency-submit>换算</button></form>
        <p class="tool-status" data-currency-status role="status">请输入金额并选择币种</p><strong data-currency-result aria-live="polite"></strong>
      </section>
    </div>
  </section>`;
}

function renderContent(route, page, context) {
  if (route === 'writing') return renderWriting(context.posts);
  if (route === 'about') return renderAbout(page, context.social);
  if (route === 'projects') return renderProjects(page);
  if (route === 'moments') return renderMoments(page);
  if (route === 'recommendations') return renderRecommendations(page);
  if (route === 'links') return renderLinks(page, context.links);
  if (route === 'tools') return renderTools();
  if (route === 'scene') return renderScene();
  return '';
}

function renderInnerPage(context) {
  const route = context.route;
  const routes = { ...ROUTES, ...(context.routes || {}) };
  const page = context.pages?.[route] || { title: route === 'writing' ? '近期文章' : '记录', summary: route === 'writing' ? '按时间与主题整理的完整记录。' : '' };
  const site = context.site || {};
  const posts = toArray(context.posts).map(post => post?.date instanceof Date && post?.path?.startsWith('/') ? post : normalizeInnerPost(post));
  const title = route === 'writing' ? '近期文章' : route === 'scene' ? '今日一景' : route === 'tools' ? '工具箱' : page.title;
  const summary = route === 'writing' ? '按月份、年份与分类浏览完整记录。' : route === 'scene' ? '每天从 Wikimedia Commons 打开一幅新的高清图像。' : route === 'tools' ? '选择一件工具，在同一张工作台上完成。' : page.summary;
  const kicker = route === 'scene' ? 'URIOSH · DAILY SCENE' : `URIOSH · ${route.toUpperCase()}`;
  const sceneScript = route === 'scene' ? '<script src="/js/personal-scene.js" defer></script>' : '';
  const toolsAssets = route === 'tools' ? '<link rel="stylesheet" href="/css/personal-tools.css"><script src="/js/personal-tools-core.js" defer></script><script src="/js/personal-tools.js" defer></script>' : '';
  const canonical = `${String(site.url || 'https://uriosh.com').replace(/\/$/, '')}${routes[route]}`;
  const documentContext = { ...context, posts };
  return `<!doctype html><html lang="zh-CN" data-personal-inner data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#eef3f2"><meta name="description" content="${escapeHtml(summary)}"><title>${escapeHtml(title)} · ${escapeHtml(site.title || 'Uriosh')}</title><link rel="canonical" href="${escapeHtml(canonical)}"><link rel="icon" href="/img/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/vendor/phosphor/regular/style.css"><link rel="stylesheet" href="/css/personal-inner.css"><link rel="stylesheet" href="/css/personal-music.css">${toolsAssets}<script src="/js/personal-desktop-core.js" defer></script><script src="/js/personal-music-core.js" defer></script><script src="/js/personal-music.js" defer></script><script src="/js/personal-inner.js" defer></script>${sceneScript}</head><body><div class="inner-ambient" aria-hidden="true"></div>${renderNav(route, routes)}<main class="inner-stage"><header class="inner-page-heading"><span class="inner-kicker">${escapeHtml(kicker)}</span><h1>${escapeHtml(title)}</h1><p>${escapeHtml(summary)}</p></header>${renderContent(route, page, documentContext)}</main><footer class="inner-footer"><span>© 2026 Uriosh</span><a href="/">返回桌面</a></footer>${renderMusicDock(context.music)}<dialog class="inner-search" id="inner-search"><form method="dialog"><header><h2>站内搜索</h2><button value="close" aria-label="关闭搜索">${icon('x')}</button></header><label>${icon('magnifying-glass')}<input type="search" aria-label="搜索关键词" placeholder="输入标题或关键词"></label><div class="inner-search-results" role="status"></div></form></dialog></body></html>`;
}

module.exports = { renderInnerPage, normalizeInnerPost, escapeHtml };
