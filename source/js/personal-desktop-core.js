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
    chooseRandomPath,
    formatCalendar,
    resolveTheme,
    filterSearchEntries
  };
}));
