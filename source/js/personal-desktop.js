(function personalDesktopBrowser() {
  'use strict';

  const root = document.documentElement;
  const core = window.PersonalDesktopCore;
  if (!root.hasAttribute('data-personal-desktop') || !core) return;

  function readRuntimeData() {
    const node = document.getElementById('personal-desktop-data');
    if (!node) return { scenes: [], articlePaths: [] };
    try {
      return JSON.parse(node.textContent || '{}');
    } catch (_error) {
      return { scenes: [], articlePaths: [] };
    }
  }

  function setTheme(theme, persist) {
    root.setAttribute('data-theme', theme);
    const toggle = document.querySelector('.theme-toggle');
    if (toggle) {
      const dark = theme === 'dark';
      toggle.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
      const icon = toggle.querySelector('.ph');
      if (icon) icon.className = `ph ph-${dark ? 'moon' : 'sun'}`;
    }
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = theme === 'dark' ? '#15221e' : '#eef3f2';
    if (persist) localStorage.setItem('uriosh-theme', theme);
  }

  function initTheme() {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const saved = localStorage.getItem('uriosh-theme');
    setTheme(core.resolveTheme(saved, media.matches), false);

    document.querySelector('.theme-toggle')?.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      setTheme(next, true);
    });

    media.addEventListener?.('change', event => {
      if (!localStorage.getItem('uriosh-theme')) setTheme(event.matches ? 'dark' : 'light', false);
    });
  }

  function initDate() {
    const calendar = core.formatCalendar(new Date(), 'Asia/Shanghai');
    document.querySelectorAll('.date-month').forEach(node => { node.textContent = calendar.month; });
    document.querySelectorAll('.date-day').forEach(node => { node.textContent = calendar.day; });
    document.querySelectorAll('.date-weekday').forEach(node => { node.textContent = calendar.weekday; });
    document.querySelectorAll('.scene-date').forEach(node => {
      node.textContent = `${calendar.month}.${calendar.day}`;
    });
  }

  function initScenes(scenes) {
    const image = document.querySelector('.scene-image');
    if (!image || !scenes.length) return;
    const now = new Date();
    const dateKey = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
    const scene = core.sceneForDate(scenes, dateKey);
    if (!scene) return;
    image.src = scene.src;
    image.alt = scene.alt || '';
  }

  function initCalendarDialog() {
    const trigger = document.querySelector('.date-disc');
    const dialog = document.getElementById('home-calendar');
    const grid = dialog?.querySelector('[data-calendar-grid]');
    const label = dialog?.querySelector('[data-calendar-label]');
    if (!trigger || !dialog || !grid || !label) return;

    const today = new Date();
    let visibleYear = today.getFullYear();
    let visibleMonth = today.getMonth();

    const render = () => {
      const calendar = core.buildMonthCalendar(visibleYear, visibleMonth, today);
      label.textContent = calendar.label;
      grid.replaceChildren(...calendar.cells.map(cell => {
        const day = document.createElement('span');
        day.textContent = String(cell.day);
        day.className = `calendar-day${cell.inMonth ? '' : ' is-outside'}${cell.isToday ? ' is-today' : ''}`;
        if (cell.isToday) day.setAttribute('aria-current', 'date');
        return day;
      }));
    };

    trigger.addEventListener('click', () => {
      render();
      dialog.showModal();
      dialog.querySelector('.calendar-close')?.focus();
    });
    dialog.querySelector('.calendar-previous')?.addEventListener('click', () => {
      visibleMonth -= 1;
      if (visibleMonth < 0) { visibleMonth = 11; visibleYear -= 1; }
      render();
    });
    dialog.querySelector('.calendar-next')?.addEventListener('click', () => {
      visibleMonth += 1;
      if (visibleMonth > 11) { visibleMonth = 0; visibleYear += 1; }
      render();
    });
    dialog.querySelector('.calendar-today')?.addEventListener('click', () => {
      visibleYear = today.getFullYear();
      visibleMonth = today.getMonth();
      render();
    });
    dialog.querySelector('.calendar-close')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => trigger.focus());
  }

  function initWander(articlePaths) {
    const button = document.querySelector('.wander-button');
    if (!button || !articlePaths.length) return;
    button.addEventListener('click', () => {
      const path = core.chooseRandomPath(articlePaths, Math.random());
      if (path) window.location.assign(path);
    });
  }

  function initMobileMenu() {
    const button = document.querySelector('.mobile-menu-toggle');
    const sidebar = document.querySelector('.desktop-sidebar');
    if (!button || !sidebar) return;

    const close = returnFocus => {
      sidebar.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', '打开导航');
      if (returnFocus) button.focus();
    };

    button.addEventListener('click', () => {
      const open = !sidebar.classList.contains('is-open');
      sidebar.classList.toggle('is-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
      if (open) sidebar.querySelector('a')?.focus();
    });

    sidebar.addEventListener('click', event => {
      if (event.target.closest('a') && window.innerWidth < 1280) close(false);
    });

    document.addEventListener('click', event => {
      if (!sidebar.classList.contains('is-open')) return;
      if (!sidebar.contains(event.target) && !button.contains(event.target)) close(false);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && sidebar.classList.contains('is-open')) close(true);
    });
  }

  function xmlText(node, selector) {
    return node.querySelector(selector)?.textContent?.trim() || '';
  }

  function parseSearchXml(xml) {
    const documentNode = new DOMParser().parseFromString(xml, 'text/xml');
    if (documentNode.querySelector('parsererror')) return [];
    return Array.from(documentNode.querySelectorAll('entry')).map(entry => ({
      title: xmlText(entry, 'title'),
      content: xmlText(entry, 'content'),
      url: xmlText(entry, 'url')
    })).filter(entry => entry.title && entry.url);
  }

  function renderSearchResults(container, entries, query) {
    container.replaceChildren();
    const results = core.filterSearchEntries(entries, query).slice(0, 8);
    if (!String(query || '').trim()) {
      const empty = document.createElement('p');
      empty.textContent = '输入关键词开始搜索。';
      container.append(empty);
      return;
    }
    if (!results.length) {
      const empty = document.createElement('p');
      empty.textContent = '没有找到相关记录。';
      container.append(empty);
      return;
    }

    results.forEach(result => {
      const link = document.createElement('a');
      const title = document.createElement('strong');
      const excerpt = document.createElement('span');
      link.className = 'search-result';
      link.href = result.url;
      title.textContent = result.title;
      excerpt.textContent = result.content.replace(/\s+/g, ' ').trim();
      link.append(title, excerpt);
      container.append(link);
    });
  }

  function initSearch() {
    const dialog = document.getElementById('home-search');
    const openButton = document.querySelector('.search-open');
    const input = dialog?.querySelector('input[type="search"]');
    const results = dialog?.querySelector('.search-results');
    if (!dialog || !openButton || !input || !results) return;

    let entries = [];
    let loading = null;
    const loadEntries = () => {
      if (entries.length) return Promise.resolve(entries);
      if (!loading) {
        loading = fetch('/search.xml')
          .then(response => response.ok ? response.text() : Promise.reject(new Error('search unavailable')))
          .then(parseSearchXml)
          .then(value => { entries = value; return entries; })
          .catch(() => {
            results.replaceChildren();
            const message = document.createElement('p');
            message.textContent = '搜索暂时不可用，请浏览近期文章。';
            results.append(message);
            return [];
          });
      }
      return loading;
    };

    openButton.addEventListener('click', () => {
      dialog.showModal();
      loadEntries().then(() => input.focus());
    });

    input.addEventListener('input', () => renderSearchResults(results, entries, input.value));
    dialog.addEventListener('click', event => {
      const rect = dialog.getBoundingClientRect();
      const outside = event.clientX < rect.left || event.clientX > rect.right
        || event.clientY < rect.top || event.clientY > rect.bottom;
      if (outside) dialog.close();
    });
    dialog.addEventListener('close', () => openButton.focus());
  }

  const runtime = readRuntimeData();
  initTheme();
  initDate();
  initCalendarDialog();
  initScenes(Array.isArray(runtime.scenes) ? runtime.scenes : []);
  initWander(Array.isArray(runtime.articlePaths) ? runtime.articlePaths : []);
  initMobileMenu();
  initSearch();
}());
