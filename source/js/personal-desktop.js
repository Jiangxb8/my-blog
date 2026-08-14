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
    document.querySelectorAll('.scene-date').forEach(node => {
      node.textContent = `${calendar.month}.${calendar.day}`;
    });
  }

  async function initScenes(scenes) {
    const image = document.querySelector('[data-scene-image]');
    const frame = document.querySelector('.scene-frame');
    const imageLink = document.querySelector('[data-scene-image-link]');
    const downloadLink = document.querySelector('[data-scene-download]');
    const date = document.querySelector('[data-scene-date]');
    const position = document.querySelector('[data-scene-position]');
    const status = document.querySelector('[data-scene-status]');
    const previous = document.querySelector('[data-scene-action="previous"]');
    const next = document.querySelector('[data-scene-action="next"]');
    if (!image || !scenes.length) return;
    const dateKeys = core.recentDateKeys(new Date(), 5, 'Asia/Shanghai');
    const navigator = core.createSceneNavigator(dateKeys, dateKeys[0]);
    const cache = new Map();
    let loading = false;
    const localScene = core.sceneForDate(scenes, navigator.current());
    if (!localScene) return;
    image.src = localScene.src;
    image.alt = localScene.alt || '';
    image.removeAttribute('data-scene-source');
    const moveNavigatorTo = dateKey => {
      while (navigator.current() !== dateKey) {
        if (dateKeys.indexOf(dateKey) > dateKeys.indexOf(navigator.current())) navigator.previous();
        else navigator.next();
      }
    };
    const renderNavigation = () => {
      if (position) position.textContent = `${navigator.position()} / ${dateKeys.length}`;
      if (previous) previous.disabled = loading || !navigator.hasPrevious();
      if (next) next.disabled = loading || !navigator.hasNext();
    };
    const renderScene = scene => {
      image.src = scene.previewUrl;
      image.alt = scene.title;
      image.dataset.sceneSource = scene.sourcePage;
      if (date) date.textContent = scene.date.slice(5).replace('-', '.');
      if (imageLink) imageLink.href = `/scene/?date=${encodeURIComponent(scene.date)}`;
      if (downloadLink) downloadLink.href = `/api/daily-scene/download?date=${encodeURIComponent(scene.date)}`;
      if (status) {
        status.textContent = '';
        status.hidden = true;
      }
      frame?.setAttribute('aria-busy', 'false');
      renderNavigation();
    };
    const loadAndDecode = async dateKey => {
      if (cache.has(dateKey)) return cache.get(dateKey);
      const scene = await core.loadDailyScene(dateKey, fetch, () => new Image());
      if (!scene) throw new Error('scene_load_failed');
      cache.set(dateKey, scene);
      return scene;
    };
    const loadDate = async dateKey => {
      loading = true;
      frame?.setAttribute('aria-busy', 'true');
      if (status) status.hidden = true;
      renderNavigation();
      try {
        const scene = await loadAndDecode(dateKey);
        moveNavigatorTo(dateKey);
        renderScene(scene);
        return true;
      } catch (_error) {
        if (status) {
          status.textContent = '未能载入这一天的景象';
          status.hidden = false;
        }
        frame?.setAttribute('aria-busy', 'false');
        return false;
      } finally {
        loading = false;
        renderNavigation();
      }
    };
    const move = async direction => {
      if (loading) return;
      const currentIndex = dateKeys.indexOf(navigator.current());
      const targetIndex = Math.min(Math.max(currentIndex + (direction < 0 ? 1 : -1), 0), dateKeys.length - 1);
      return loadDate(dateKeys[targetIndex]);
    };

    if (imageLink) imageLink.href = `/scene/?date=${encodeURIComponent(navigator.current())}`;
    if (downloadLink) downloadLink.href = `/api/daily-scene/download?date=${encodeURIComponent(navigator.current())}`;
    if (date) date.textContent = navigator.current().slice(5).replace('-', '.');
    renderNavigation();
    previous?.addEventListener('click', () => move(-1));
    next?.addEventListener('click', () => move(1));
    await loadDate(navigator.current());
  }

  function initCalendarCard() {
    const card = document.querySelector('.calendar-card');
    const grid = card?.querySelector('[data-calendar-grid]');
    const label = card?.querySelector('[data-calendar-label]');
    const previous = card?.querySelector('.calendar-previous');
    const next = card?.querySelector('.calendar-next');
    const todayButton = card?.querySelector('.calendar-today');
    if (!card || !grid || !label || !previous || !next || !todayButton) return;
    const today = new Date();
    const date = core.formatCalendar(today, 'Asia/Shanghai');
    let visibleYear = today.getFullYear();
    let visibleMonth = today.getMonth();
    let selectedKey = '';

    const render = () => {
      const calendar = core.buildMonthCalendar(visibleYear, visibleMonth, today);
      const showingToday = visibleYear === today.getFullYear() && visibleMonth === today.getMonth();
      const weekdays = { MON: '一', TUE: '二', WED: '三', THU: '四', FRI: '五', SAT: '六', SUN: '日' };
      label.textContent = showingToday
        ? `${visibleYear}年${visibleMonth + 1}月${Number(date.day)}日 星期${weekdays[date.weekday] || ''}`
        : `${visibleYear}年${visibleMonth + 1}月`;
      todayButton.hidden = showingToday;
      grid.replaceChildren(...calendar.cells.map(cell => {
        const day = document.createElement(cell.inMonth ? 'button' : 'span');
        day.textContent = String(cell.day);
        day.className = `calendar-day${cell.inMonth ? '' : ' is-outside'}${cell.isToday ? ' is-today' : ''}`;
        if (cell.inMonth) {
          const key = `${cell.year}-${cell.monthIndex}-${cell.day}`;
          const selected = key === selectedKey;
          day.type = 'button';
          day.setAttribute('aria-label', `${cell.year}年${cell.monthIndex + 1}月${cell.day}日`);
          day.setAttribute('aria-pressed', String(selected));
          day.classList.toggle('is-selected', selected);
          day.addEventListener('click', () => {
            selectedKey = key;
            render();
          });
        }
        if (cell.isToday) day.setAttribute('aria-current', 'date');
        return day;
      }));
    };

    previous.addEventListener('click', () => {
      const month = core.shiftCalendarMonth(visibleYear, visibleMonth, -1);
      visibleYear = month.year;
      visibleMonth = month.monthIndex;
      render();
    });
    next.addEventListener('click', () => {
      const month = core.shiftCalendarMonth(visibleYear, visibleMonth, 1);
      visibleYear = month.year;
      visibleMonth = month.monthIndex;
      render();
    });
    todayButton.addEventListener('click', () => {
      visibleYear = today.getFullYear();
      visibleMonth = today.getMonth();
      selectedKey = `${visibleYear}-${visibleMonth}-${today.getDate()}`;
      render();
    });
    render();
  }

  function initSiteStats() {
    const panel = document.querySelector('.site-stats');
    const viewsNode = panel?.querySelector('[data-stat="views"]');
    const likesNode = panel?.querySelector('[data-stat="likes"]');
    const modeNode = panel?.querySelector('.stats-mode');
    const likeButton = panel?.querySelector('.site-like-toggle');
    if (!panel || !viewsNode || !likesNode || !modeNode || !likeButton) return;

    const localPreview = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
    const formatter = new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 });
    let state = core.normalizeSiteStats({});

    const render = value => {
      state = core.normalizeSiteStats(value);
      viewsNode.textContent = state.views === null ? '—' : formatter.format(state.views);
      likesNode.textContent = state.likes === null ? '—' : formatter.format(state.likes);
      modeNode.textContent = state.mode === 'cloud' ? '云端同步' : state.mode === 'local' ? '本机预览' : '暂不可用';
      likeButton.setAttribute('aria-pressed', String(state.liked));
      likeButton.classList.toggle('is-liked', state.liked);
      const icon = likeButton.querySelector('.ph');
      if (icon) icon.className = `ph ph-${state.liked ? 'heart-fill' : 'heart'}`;
      likeButton.disabled = state.likes === null;
    };

    const readLocal = () => {
      let views = Number.parseInt(localStorage.getItem('uriosh-local-views') || '0', 10) || 0;
      if (!sessionStorage.getItem('uriosh-local-viewed')) {
        views += 1;
        localStorage.setItem('uriosh-local-views', String(views));
        sessionStorage.setItem('uriosh-local-viewed', '1');
      }
      return {
        views,
        likes: Number.parseInt(localStorage.getItem('uriosh-local-likes') || '0', 10) || 0,
        liked: localStorage.getItem('uriosh-local-liked') === '1',
        mode: 'local'
      };
    };

    const load = async () => {
      if (localPreview) return readLocal();
      const response = await fetch('/api/site-stats', { headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error('stats unavailable');
      return response.json();
    };

    load().then(render).catch(() => render({}));

    likeButton.addEventListener('click', async () => {
      likeButton.disabled = true;
      try {
        if (state.mode === 'local') {
          const liked = !state.liked;
          const likes = Math.max(0, state.likes + (liked ? 1 : -1));
          localStorage.setItem('uriosh-local-liked', liked ? '1' : '0');
          localStorage.setItem('uriosh-local-likes', String(likes));
          render({ ...state, liked, likes });
          return;
        }
        const response = await fetch('/api/site-stats/like', { method: 'POST', headers: { accept: 'application/json' } });
        if (!response.ok) throw new Error('like unavailable');
        render(await response.json());
      } catch (_error) {
        modeNode.textContent = '同步失败';
      } finally {
        likeButton.disabled = state.likes === null;
      }
    });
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
  initCalendarCard();
  window.PersonalMusic?.init();
  initSiteStats();
  initScenes(Array.isArray(runtime.scenes) ? runtime.scenes : []);
  initWander(Array.isArray(runtime.articlePaths) ? runtime.articlePaths : []);
  initMobileMenu();
  initSearch();
}());
