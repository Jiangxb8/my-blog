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
    const detailLink = document.querySelector('.scene-detail-link');
    if (!image || !scenes.length) return;
    const dateKey = core.formatDateKey(new Date(), 'Asia/Shanghai');
    const localScene = core.sceneForDate(scenes, dateKey);
    if (!localScene) return;
    image.src = localScene.src;
    image.alt = localScene.alt || '';
    image.removeAttribute('data-scene-source');
    if (detailLink) detailLink.href = `/scene/?date=${encodeURIComponent(dateKey)}`;

    try {
      const response = await fetch(`/api/daily-scene?date=${encodeURIComponent(dateKey)}`);
      if (!response.ok) return;
      const scene = core.normalizeDailyScenePayload(await response.json());
      if (!scene) return;
      const nextImage = new Image();
      nextImage.src = scene.previewUrl;
      if (typeof nextImage.decode === 'function') {
        await nextImage.decode();
      } else if (!nextImage.complete) {
        await new Promise((resolve, reject) => {
          nextImage.addEventListener('load', resolve, { once: true });
          nextImage.addEventListener('error', reject, { once: true });
        });
      }
      image.src = scene.previewUrl;
      image.alt = scene.title;
      image.dataset.sceneSource = scene.sourcePage;
    } catch (_error) {
      // The generated local scene remains visible when remote loading fails.
    }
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
      label.textContent = showingToday
        ? `${visibleYear}/${visibleMonth + 1}/${Number(date.day)} ${date.weekday}`
        : `${visibleYear}/${visibleMonth + 1}`;
      grid.replaceChildren(...calendar.cells.map(cell => {
        const day = document.createElement(cell.inMonth ? 'button' : 'span');
        day.textContent = cell.inMonth ? String(cell.day) : '';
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

  function initMusic() {
    const player = document.querySelector('.music-capsule');
    const audio = player?.querySelector('.music-audio');
    const toggle = player?.querySelector('.music-toggle');
    const previous = player?.querySelector('.music-previous');
    const next = player?.querySelector('.music-next');
    const title = player?.querySelector('[data-music-title]');
    const artist = player?.querySelector('[data-music-artist]');
    const cover = player?.querySelector('.music-cover');
    const status = player?.querySelector('.music-status');
    const progress = player?.querySelector('.music-progress i');
    if (!player || !audio || !toggle || !previous || !next || !title || !artist || !cover || !status || !progress) return;

    let tracks = [];
    let trackIndex = 0;
    let loading;
    let wantsPlayback = false;
    let failedTracks = 0;
    const localCover = cover?.getAttribute('src') || '';

    const setPlayingState = playing => {
      player.classList.toggle('is-playing', playing);
      toggle.setAttribute('aria-label', playing ? '暂停音乐' : '播放音乐');
      const icon = toggle.querySelector('.ph');
      if (icon) icon.className = `ph ph-${playing ? 'pause' : 'play'}`;
    };

    const setTrack = index => {
      if (!tracks.length) return;
      trackIndex = (index + tracks.length) % tracks.length;
      const track = tracks[trackIndex];
      audio.src = track.url;
      title.textContent = track.title;
      artist.textContent = track.artist;
      cover.src = track.cover;
      status.textContent = '点击播放';
      progress.style.width = '0%';
    };

    const fetchPlaylist = async () => {
      const endpoints = [player.dataset.playlistApi, player.dataset.playlistFallbackApi].filter(Boolean);
      for (const endpoint of endpoints) {
        try {
          const response = await fetch(endpoint, { headers: { accept: 'application/json' } });
          if (!response.ok) continue;
          const normalized = core.normalizePlaylistPayload(await response.json());
          if (normalized.length) return normalized;
        } catch (_error) {
          // Try the next source. The final state below remains explicit if every source fails.
        }
      }
      throw new Error('playlist unavailable');
    };

    const loadPlaylist = () => {
      if (tracks.length) return Promise.resolve(tracks);
      if (!loading) {
        status.textContent = '歌单加载中';
        loading = fetchPlaylist().then(result => {
          tracks = result;
          setTrack(0);
          previous.disabled = tracks.length < 2;
          next.disabled = tracks.length < 2;
          return tracks;
        }).catch(error => {
          status.textContent = '站内播放暂不可用';
          player.classList.add('has-error');
          throw error;
        });
      }
      return loading;
    };

    const playCurrent = async () => {
      try {
        await loadPlaylist();
        status.textContent = '连接音源中';
        await audio.play();
      } catch (error) {
        if (error?.name === 'NotAllowedError') status.textContent = '请再点击一次播放';
        setPlayingState(false);
      }
    };

    toggle.addEventListener('click', () => {
      if (!audio.paused) {
        wantsPlayback = false;
        audio.pause();
        return;
      }
      wantsPlayback = true;
      playCurrent();
    });

    const changeTrack = direction => {
      const continuePlaying = wantsPlayback || !audio.paused;
      wantsPlayback = continuePlaying;
      audio.pause();
      setTrack(core.adjacentTrackIndex(trackIndex, tracks.length, direction));
      if (continuePlaying) playCurrent();
    };

    previous.addEventListener('click', () => changeTrack(-1));
    next.addEventListener('click', () => changeTrack(1));

    audio.addEventListener('play', () => {
      failedTracks = 0;
      status.textContent = '正在播放';
      setPlayingState(true);
    });
    audio.addEventListener('pause', () => {
      if (!audio.ended) status.textContent = '已暂停';
      setPlayingState(false);
    });
    audio.addEventListener('timeupdate', () => {
      const percent = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      progress.style.width = `${Math.min(100, Math.max(0, percent))}%`;
    });
    audio.addEventListener('ended', () => {
      if (!tracks.length) return;
      setTrack(trackIndex + 1);
      if (wantsPlayback) playCurrent();
    });
    audio.addEventListener('error', () => {
      if (!wantsPlayback || !tracks.length) return;
      failedTracks += 1;
      if (failedTracks >= Math.min(tracks.length, 6)) {
        wantsPlayback = false;
        status.textContent = '音源受限，请使用 QQ 歌单';
        player.classList.add('has-error');
        setPlayingState(false);
        return;
      }
      setTrack(trackIndex + 1);
      playCurrent();
    });
    cover.addEventListener('error', () => {
      if (localCover && cover.getAttribute('src') !== localCover) cover.src = localCover;
    });

    loadPlaylist().catch(() => {});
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
  initMusic();
  initSiteStats();
  initScenes(Array.isArray(runtime.scenes) ? runtime.scenes : []);
  initWander(Array.isArray(runtime.articlePaths) ? runtime.articlePaths : []);
  initMobileMenu();
  initSearch();
}());
