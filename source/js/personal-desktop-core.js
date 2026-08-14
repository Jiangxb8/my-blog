(function personalDesktopCoreFactory(root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.PersonalDesktopCore = core;
}(typeof window !== 'undefined' ? window : globalThis, function createCore() {
  'use strict';

  function nextSceneIndex(currentIndex, sceneCount) {
    if (!Number.isInteger(sceneCount) || sceneCount <= 1) return 0;
    const current = Number.isInteger(currentIndex) ? currentIndex : 0;
    return (current + 1) % sceneCount;
  }

  function sceneForDate(scenes, dateKey) {
    if (!Array.isArray(scenes) || scenes.length === 0) return undefined;
    const seed = String(dateKey || '')
      .split('')
      .reduce((total, character) => total + (/\d/.test(character) ? Number(character) : 0), 0);
    return scenes[seed % scenes.length];
  }

  function formatDateKey(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timeZone || 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date);
    const get = type => parts.find(part => part.type === type)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }

  function recentDateKeys(anchorDate, count, timeZone) {
    const length = Number.isInteger(count) && count > 0 ? count : 0;
    if (length === 0) return [];
    const anchorKey = formatDateKey(anchorDate instanceof Date ? anchorDate : new Date(anchorDate), timeZone);
    const [year, month, day] = anchorKey.split('-').map(Number);
    return Array.from({ length }, (_value, index) => {
      const date = new Date(Date.UTC(year, month - 1, day - index));
      return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
    });
  }

  function createSceneNavigator(dateKeys, initialDate) {
    const dates = Array.isArray(dateKeys) ? [...new Set(dateKeys.filter(isValidDateKey))] : [];
    let index = Math.max(0, dates.indexOf(initialDate));
    return {
      current: () => dates[index],
      position: () => dates.length ? index + 1 : 0,
      previous() {
        if (index < dates.length - 1) index += 1;
        return dates[index];
      },
      next() {
        if (index > 0) index -= 1;
        return dates[index];
      },
      hasPrevious: () => index < dates.length - 1,
      hasNext: () => index > 0
    };
  }

  function isValidDateKey(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }

  function isSafeSceneUrl(value) {
    const url = String(value || '').trim();
    if (url.startsWith('/img/') && !url.startsWith('//')) return true;
    return isHttpsUrl(url);
  }

  function normalizeDailyScenePayload(payload) {
    const title = String(payload?.title || '').trim();
    const previewUrl = String(payload?.previewUrl || '').trim();
    const originalUrl = String(payload?.originalUrl || '').trim();
    if (!isValidDateKey(payload?.date) || !title
      || !isSafeSceneUrl(previewUrl) || !isSafeSceneUrl(originalUrl)) return null;
    return {
      date: payload.date,
      title,
      description: String(payload.description || '').trim(),
      artist: String(payload.artist || '').trim(),
      licenseName: String(payload.licenseName || '').trim(),
      licenseUrl: String(payload.licenseUrl || '').trim(),
      sourcePage: String(payload.sourcePage || '').trim(),
      previewUrl,
      originalUrl,
      width: Number.isFinite(payload.width) ? payload.width : null,
      height: Number.isFinite(payload.height) ? payload.height : null,
      isFallback: payload.isFallback === true
    };
  }

  async function loadDailyScene(dateKey, fetcher, createImage) {
    try {
      const response = await fetcher(`/api/daily-scene?date=${encodeURIComponent(dateKey)}`);
      let scene = response.ok ? normalizeDailyScenePayload(await response.json()) : null;
      if (!scene || scene.isFallback) {
        const direct = await resolveDailySceneDirect(dateKey, fetcher);
        if (direct) scene = direct;
      }
      if (!scene) return null;
      const nextImage = createImage();
      nextImage.src = scene.previewUrl;
      if (typeof nextImage.decode === 'function') {
        await nextImage.decode();
      } else if (!nextImage.complete) {
        await new Promise((resolve, reject) => {
          nextImage.addEventListener('load', resolve, { once: true });
          nextImage.addEventListener('error', reject, { once: true });
        });
      }
      return scene;
    } catch (_error) {
      return null;
    }
  }

  async function resolveDailySceneDirect(dateKey, fetcher) {
    const endpoint = 'https://commons.wikimedia.org/w/api.php';
    const query = params => `${endpoint}?${new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', origin: '*', ...params
    })}`;
    try {
      const templateResponse = await fetcher(query({ prop: 'images', titles: `Template:Potd/${dateKey}` }));
      if (!templateResponse?.ok) return null;
      const file = (await templateResponse.json())?.query?.pages?.[0]?.images?.[0]?.title;
      if (!/\.(jpe?g|png|webp)$/i.test(file || '')) return null;
      const imageResponse = await fetcher(query({ prop: 'imageinfo', titles: file, iiprop: 'url|size', iiurlwidth: '1600' }));
      if (!imageResponse?.ok) return null;
      const info = (await imageResponse.json())?.query?.pages?.[0]?.imageinfo?.[0];
      return normalizeDailyScenePayload({
        date: dateKey,
        title: file.replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''),
        description: '',
        artist: 'Wikimedia Commons contributor',
        licenseName: '许可信息请见来源页',
        licenseUrl: '',
        sourcePage: info?.descriptionurl || '',
        previewUrl: info?.thumburl,
        originalUrl: info?.url,
        width: Number(info?.width) || null,
        height: Number(info?.height) || null,
        isFallback: false
      });
    } catch (_error) {
      return null;
    }
  }

  function chooseRandomPath(paths, randomValue) {
    if (!Array.isArray(paths) || paths.length === 0) return '';
    const value = Number.isFinite(randomValue) ? randomValue : 0;
    const safeValue = Math.min(Math.max(value, 0), 0.999999999);
    return paths[Math.floor(safeValue * paths.length)] || '';
  }

  function formatCalendar(date, timeZone) {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || 'Asia/Shanghai',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short'
    }).formatToParts(date);
    const get = type => parts.find(part => part.type === type)?.value || '';
    return {
      month: get('month'),
      day: get('day'),
      weekday: get('weekday').toUpperCase()
    };
  }

  function buildMonthCalendar(year, monthIndex, today) {
    const firstDay = new Date(year, monthIndex, 1);
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const todayDate = today instanceof Date ? today : new Date();
    const cells = Array.from({ length: 42 }, (_value, index) => {
      const date = new Date(year, monthIndex, index - mondayOffset + 1);
      return {
        day: date.getDate(),
        monthIndex: date.getMonth(),
        year: date.getFullYear(),
        weekday: (date.getDay() + 6) % 7,
        inMonth: date.getMonth() === monthIndex,
        isToday: date.getFullYear() === todayDate.getFullYear()
          && date.getMonth() === todayDate.getMonth()
          && date.getDate() === todayDate.getDate()
      };
    });

    return {
      label: `${year}年${monthIndex + 1}月`,
      year,
      monthIndex,
      cells
    };
  }

  function adjacentTrackIndex(currentIndex, trackCount, direction) {
    if (!Number.isInteger(trackCount) || trackCount <= 0) return 0;
    const current = Number.isInteger(currentIndex) ? currentIndex : 0;
    const step = direction < 0 ? -1 : 1;
    return (current + step + trackCount) % trackCount;
  }

  function shiftCalendarMonth(year, monthIndex, direction) {
    const date = new Date(year, monthIndex + (direction < 0 ? -1 : 1), 1);
    return { year: date.getFullYear(), monthIndex: date.getMonth() };
  }

  function isHttpsUrl(value) {
    try {
      return new URL(String(value || '')).protocol === 'https:';
    } catch (_error) {
      return false;
    }
  }

  function normalizePlaylistPayload(payload) {
    if (!Array.isArray(payload)) return [];
    return payload.map(track => ({
      title: String(track?.title || track?.name || '').trim(),
      artist: String(track?.artist || '').trim(),
      url: String(track?.url || '').trim(),
      cover: String(track?.cover || track?.pic || '').trim()
    })).filter(track => track.title && track.artist && isHttpsUrl(track.url) && isHttpsUrl(track.cover));
  }

  function normalizeSiteStats(payload) {
    const views = Number.isInteger(payload?.views) && payload.views >= 0 ? payload.views : null;
    const likes = Number.isInteger(payload?.likes) && payload.likes >= 0 ? payload.likes : null;
    const mode = payload?.mode === 'cloud' || payload?.mode === 'local' ? payload.mode : 'unavailable';
    if (views === null || likes === null) {
      return { views: null, likes: null, liked: false, mode: 'unavailable' };
    }
    return { views, likes, liked: payload?.liked === true, mode };
  }

  function resolveTheme(savedTheme, systemPrefersDark) {
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme;
    return systemPrefersDark ? 'dark' : 'light';
  }

  function filterSearchEntries(entries, query) {
    const needle = String(query || '').trim().toLocaleLowerCase();
    if (!needle) return [];
    return (Array.isArray(entries) ? entries : []).filter(entry => {
      const haystack = `${entry.title || ''} ${entry.content || ''}`.toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }

  return {
    nextSceneIndex,
    sceneForDate,
    formatDateKey,
    recentDateKeys,
    createSceneNavigator,
    normalizeDailyScenePayload,
    loadDailyScene,
    resolveDailySceneDirect,
    chooseRandomPath,
    formatCalendar,
    buildMonthCalendar,
    adjacentTrackIndex,
    shiftCalendarMonth,
    normalizePlaylistPayload,
    normalizeSiteStats,
    resolveTheme,
    filterSearchEntries
  };
}));
