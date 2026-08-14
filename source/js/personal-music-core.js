(function personalMusicCoreFactory(root, factory) {
  const core = factory();
  if (typeof module === 'object' && module.exports) module.exports = core;
  if (root) root.PersonalMusicCore = core;
}(typeof window !== 'undefined' ? window : globalThis, function createMusicCore() {
  'use strict';

  const MODES = new Set(['order', 'shuffle', 'repeat-one']);
  const SOURCE_KINDS = new Set(['qq', 'history', 'direct']);

  function isHttpsUrl(value) {
    try {
      return new URL(String(value || '')).protocol === 'https:';
    } catch (_error) {
      return false;
    }
  }

  function isSafeCover(value) {
    const cover = String(value || '').trim();
    return (cover.startsWith('/img/') && !cover.startsWith('//')) || isHttpsUrl(cover);
  }

  function string(value) {
    return String(value || '').trim();
  }

  function normalizeTrack(track = {}) {
    const id = string(track.id);
    const title = string(track.title);
    const artist = string(track.artist);
    const url = string(track.url);
    const cover = string(track.cover);
    const mime = string(track.mime);
    const sourceUrl = string(track.sourceUrl || track.source_url);
    const licenseName = string(track.licenseName || track.license_name);
    if (!id || !title || !artist || !isHttpsUrl(url) || !isSafeCover(cover)
      || !/^audio\/[a-z0-9!#$&^_.+-]+$/i.test(mime) || !isHttpsUrl(sourceUrl) || !licenseName) return null;
    return { id, title, artist, url, cover, mime, sourceUrl, licenseName };
  }

  function normalizeMusicSources(value) {
    const sourceList = Array.isArray(value?.sources) ? value.sources : [];
    if (!sourceList.length) return [];

    const seen = new Set();
    const normalized = sourceList.map(source => {
      const id = string(source?.id);
      const label = string(source?.label);
      const kind = string(source?.kind);
      if (!id || !label || !SOURCE_KINDS.has(kind) || seen.has(id)) return null;
      seen.add(id);
      const playlistId = string(source.playlistId || source.playlist_id);
      const shareUrl = string(source.shareUrl || source.share_url);
      if (kind === 'qq' && (!/^\d{6,20}$/.test(playlistId) || !isHttpsUrl(shareUrl))) return null;
      return {
        id,
        label,
        kind,
        playlistId: kind === 'qq' ? playlistId : '',
        shareUrl: kind === 'qq' ? shareUrl : '',
        tracks: kind === 'direct'
          ? (Array.isArray(source.tracks) ? source.tracks : []).map(normalizeTrack).filter(Boolean)
          : []
      };
    });
    if (!normalized.every(Boolean)) return [];
    if (!normalized.some(source => source.kind === 'qq')) return [];
    if (!normalized.some(source => source.kind === 'direct' && source.tracks.length)) return [];
    return normalized;
  }

  function sourceLengthEntries(sourceLengths) {
    if (sourceLengths && typeof sourceLengths === 'object' && !Array.isArray(sourceLengths)) {
      return Object.entries(sourceLengths).map(([id, length]) => [id, Number.isInteger(length) && length > 0 ? length : 0]);
    }
    return [];
  }

  function normalizeMusicState(value = {}, sourceLengths = {}) {
    const entries = sourceLengthEntries(sourceLengths);
    const sourceId = entries.some(([id]) => id === value.sourceId)
      ? String(value.sourceId)
      : (entries[0]?.[0] || '');
    const length = entries.find(([id]) => id === sourceId)?.[1] || 0;
    const requestedIndex = Number.isInteger(value.trackIndex) ? value.trackIndex : 0;
    // A zero length means the source has not loaded yet; keep the requested index
    // so it survives until the real track list arrives and can clamp it.
    const trackIndex = length ? Math.min(Math.max(requestedIndex, 0), length - 1) : Math.max(requestedIndex, 0);
    const volumeValue = Number(value.volume);
    const currentTimeValue = Number(value.currentTime);
    return {
      sourceId,
      trackIndex,
      mode: MODES.has(value.mode) ? value.mode : 'order',
      volume: Number.isFinite(volumeValue) ? Math.min(Math.max(volumeValue, 0), 1) : 1,
      currentTime: Number.isFinite(currentTimeValue) && currentTimeValue > 0 ? currentTimeValue : 0,
      minimized: value.minimized === true || value.minimized === 1,
      closed: value.closed === true,
      wantsPlayback: value.wantsPlayback === true
    };
  }

  function playableIndices(length, unavailableSet) {
    const unavailable = unavailableSet instanceof Set ? unavailableSet : new Set(unavailableSet || []);
    if (!Number.isInteger(length) || length <= 0) return [];
    return Array.from({ length }, (_value, index) => index).filter(index => !unavailable.has(index));
  }

  function adjacentPlayableIndex(current, length, direction, unavailableSet) {
    const playable = playableIndices(length, unavailableSet);
    if (!playable.length) return -1;
    const step = direction < 0 ? -1 : 1;
    const start = Number.isInteger(current) ? current : 0;
    for (let offset = 1; offset <= length; offset += 1) {
      const index = (start + (step * offset) + length) % length;
      if (playable.includes(index)) return index;
    }
    return playable[0];
  }

  function nextPlaybackIndex(state = {}, length, unavailableSet, randomValue) {
    const playable = playableIndices(length, unavailableSet);
    if (!playable.length) return -1;
    const current = Number.isInteger(state.trackIndex) ? state.trackIndex : 0;
    if (state.mode === 'repeat-one' && playable.includes(current)) return current;
    if (state.mode === 'shuffle') {
      const candidates = playable.length > 1 ? playable.filter(index => index !== current) : playable;
      const random = Number.isFinite(randomValue) ? Math.min(Math.max(randomValue, 0), 0.999999999) : 0;
      return candidates[Math.floor(random * candidates.length)];
    }
    return adjacentPlayableIndex(current, length, 1, unavailableSet);
  }

  return {
    normalizeMusicSources,
    normalizeMusicState,
    adjacentPlayableIndex,
    nextPlaybackIndex
  };
}));
