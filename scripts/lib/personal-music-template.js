'use strict';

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
  if ((url.startsWith('/img/') || /^https:\/\//i.test(url)) && !url.startsWith('//')) return url;
  return fallback;
}

function icon(name) {
  return `<i class="ph ph-${name}" aria-hidden="true"></i>`;
}

function musicSources(music) {
  return Array.isArray(music?.sources) ? music.sources : [];
}

function dataForHtml(value) {
  return JSON.stringify(value).replaceAll('&', '\\u0026').replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
}

function renderMusicControls(className = '') {
  return `<div class="${className}" aria-label="音乐播放控制">
    <button class="music-control-target" type="button" data-music-action="previous" aria-label="上一首">${icon('skip-back')}</button>
    <button class="music-control-target" type="button" data-music-action="toggle" aria-label="播放音乐">${icon('play')}</button>
    <button class="music-control-target" type="button" data-music-action="next" aria-label="下一首">${icon('skip-forward')}</button>
  </div>`;
}

function renderMusicDock(music) {
  const sources = musicSources(music);
  if (!sources.length) return '';
  const fallbackCover = safeUrl(music.fallbackCover, '/img/personal-desktop/music-live.jpg');
  const tabs = sources.map((source, index) => `<button type="button" role="tab" id="music-tab-${escapeHtml(source.id)}" aria-controls="music-source-panel" data-music-source="${escapeHtml(source.id)}" aria-selected="${index === 0 ? 'true' : 'false'}" tabindex="${index === 0 ? '0' : '-1'}">${escapeHtml(source.label)}</button>`).join('');
  return `<section class="music-dock music-capsule" data-music-dock data-music-sources="${escapeHtml(dataForHtml(sources))}" aria-label="音乐播放器">
    <header><span>音乐</span><div class="music-dock-actions"><button type="button" data-music-action="minimize" aria-label="最小化音乐播放器">${icon('minus')}</button><button type="button" data-music-action="close" aria-label="关闭音乐播放器">${icon('x')}</button></div></header>
    <div class="music-source-tabs" role="tablist" aria-label="音乐来源">${tabs}</div>
    <div class="music-now-playing"><img class="music-cover" data-music-cover src="${escapeHtml(fallbackCover)}" alt="" width="72" height="72"><div><span>正在播放</span><strong data-music-title>等待选择</strong><small data-music-artist>—</small><p data-music-status aria-live="polite">点击播放</p></div></div>
    ${renderMusicControls('music-controls')}
    <button class="music-expand" type="button" data-music-action="expand" aria-label="展开音乐播放器">${icon('caret-up')}</button>
    <div class="music-dock-settings"><input class="music-volume" type="range" data-music-volume min="0" max="100" step="1" value="100" aria-label="音量"><button type="button" data-music-action="mute" aria-label="静音">${icon('speaker-high')}</button><button type="button" data-music-action="mode" aria-label="播放模式：顺序播放">${icon('repeat')}</button></div>
    <div class="music-queue" id="music-source-panel" role="tabpanel" aria-labelledby="music-tab-${escapeHtml(sources[0].id)}" data-music-queue><p data-music-queue-status aria-live="polite">播放队列</p><ul></ul></div>
    <audio class="music-audio" data-music-audio preload="none"></audio>
    <button class="music-restore" type="button" data-music-action="restore" aria-label="恢复音乐播放器"><img data-music-cover src="${escapeHtml(fallbackCover)}" alt="" width="34" height="34"></button>
  </section>`;
}

function renderMusicSummary(music) {
  if (!musicSources(music).length) return '';
  return `<section class="music-summary" data-music-summary aria-label="正在播放">
    <img data-music-cover src="${escapeHtml(safeUrl(music.fallbackCover, '/img/personal-desktop/music-live.jpg'))}" alt="" width="76" height="76">
    <div class="music-summary-copy"><span>正在播放</span><strong data-music-title>等待选择</strong><small data-music-artist>—</small>
      ${renderMusicControls('music-summary-controls')}
    </div>
  </section>`;
}

module.exports = { renderMusicDock, renderMusicSummary };
