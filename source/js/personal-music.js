(function personalMusicFactory(root, factory) {
  const client = factory();
  if (typeof module === 'object' && module.exports) module.exports = client;
  if (root) root.PersonalMusic = client;
}(typeof window !== 'undefined' ? window : globalThis, function createMusicClient() {
  'use strict';

  const STATE_KEY = 'uriosh-music-state-v1';
  const INNER_OPEN_KEY = 'uriosh-music-inner-open';
  const HISTORY_KEY = 'uriosh-playable-track-ids-v1';

  function parseJson(value, fallback) {
    try { return JSON.parse(value); } catch (_error) { return fallback; }
  }

  function isHttpsUrl(value) {
    try { return new URL(String(value || '')).protocol === 'https:'; } catch (_error) { return false; }
  }

  function normalizeStoredTrack(value) {
    const track = value?.version === 1 ? value.track : null;
    const id = String(track?.id || '').trim();
    const title = String(track?.title || '').trim();
    const artist = String(track?.artist || '').trim();
    const url = String(track?.url || '').trim();
    const cover = String(track?.cover || '').trim();
    const mime = String(track?.mime || '').trim();
    const sourceUrl = String(track?.sourceUrl || '').trim();
    const licenseName = String(track?.licenseName || '').trim();
    const safeCover = !cover || cover.startsWith('/img/') || isHttpsUrl(cover);
    const safeMime = !mime || /^audio\/[a-z0-9!#$&^_.+-]+$/i.test(mime);
    if (!id || !title || !artist || !isHttpsUrl(url) || !safeCover || !safeMime) return null;
    if (sourceUrl && !isHttpsUrl(sourceUrl)) return null;
    return { id, title, artist, url, cover, mime, sourceUrl, licenseName };
  }

  function readHistory(storage) {
    const value = parseJson(storage?.getItem(HISTORY_KEY) || '[]', []);
    if (!Array.isArray(value)) return [];
    return value.map(normalizeStoredTrack).filter(Boolean);
  }

  function createMusicController(root, options = {}) {
    const document = root?.document;
    const core = root?.PersonalMusicCore;
    const storage = options.storage || root?.localStorage;
    const dock = document?.querySelector('[data-music-dock]');
    const audio = dock?.querySelector('[data-music-audio]');
    const sources = parseJson(dock?.dataset?.musicSources || '[]', []);
    const sourceById = new Map(sources.map(source => [source.id, { ...source, tracks: [...(source.tracks || [])] }]));
    const unavailableBySource = new Map(sources.map(source => [source.id, source.id === 'ambient' && options.unavailable instanceof Set ? options.unavailable : new Set()]));
    const titleNodes = [...(document?.querySelectorAll('[data-music-title]') || [])];
    const artistNodes = [...(document?.querySelectorAll('[data-music-artist]') || [])];
    const coverNodes = [...(document?.querySelectorAll('[data-music-cover]') || [])];
    const sourceButtons = [...(dock?.querySelectorAll('[data-music-source]') || [])];
    const actionButtons = [...(document?.querySelectorAll('[data-music-action]') || [])];
    const status = dock?.querySelector('[data-music-status]');
    const queueStatus = dock?.querySelector('[data-music-queue-status]');
    const queuePanel = dock?.querySelector('[data-music-queue]');
    const queueList = dock?.querySelector('[data-music-queue] ul');
    const volumeInput = dock?.querySelector('[data-music-volume]');
    const fallbackCover = coverNodes[0]?.getAttribute('src') || '/img/personal-desktop/music-live.jpg';
    const fetcher = options.fetch || root?.fetch?.bind(root);
    const isInnerPage = Boolean(document?.documentElement?.hasAttribute?.('data-personal-inner'));
    let state = core?.normalizeMusicState({}, sourceLengths()) || {};
    let pendingSeek = 0;
    let initialized = false;
    let destroyed = false;
    let loadingSource = null;
    let playlistController = null;
    let volumeBeforeMute = 1;

    function sourceLengths() {
      return Object.fromEntries([...sourceById].map(([id, source]) => [id, source.tracks.length]));
    }

    function currentSource() { return sourceById.get(state.sourceId); }
    function currentTracks() { return currentSource()?.tracks || []; }
    function currentTrack() { return currentTracks()[state.trackIndex] || null; }
    function currentUnavailable() { return unavailableBySource.get(state.sourceId) || new Set(); }

    function writeStorage(key, value) {
      if (destroyed) return;
      try { storage?.setItem(key, JSON.stringify(value)); } catch (_error) { /* Storage can be unavailable. */ }
    }

    function persist() {
      state = core.normalizeMusicState(state, sourceLengths());
      writeStorage(STATE_KEY, state);
    }

    function setStatus(message) {
      if (destroyed) return;
      if (status) status.textContent = message;
      if (queueStatus) queueStatus.textContent = message;
    }

    function setPlaying(playing) {
      if (destroyed) return;
      dock?.classList.toggle('is-playing', playing);
      for (const button of actionButtons.filter(node => node.dataset?.musicAction === 'toggle')) {
        button.setAttribute('aria-label', playing ? '暂停音乐' : '播放音乐');
        const icon = button.querySelector?.('.ph');
        if (icon) icon.className = `ph ph-${playing ? 'pause' : 'play'}`;
      }
    }

    function renderVolume() {
      if (destroyed) return;
      const percent = String(Math.round((state.volume ?? 1) * 100));
      if (volumeInput && volumeInput.value !== percent) volumeInput.value = percent;
      const iconName = state.volume === 0 ? 'speaker-x' : state.volume < 0.5 ? 'speaker-low' : 'speaker-high';
      for (const button of actionButtons.filter(node => node.dataset?.musicAction === 'mute')) {
        const icon = button.querySelector?.('.ph');
        if (icon) icon.className = `ph ph-${iconName}`;
        button.setAttribute('aria-label', state.volume === 0 ? '取消静音' : '静音');
      }
    }

    function renderMode() {
      if (destroyed) return;
      const iconName = state.mode === 'shuffle' ? 'shuffle' : state.mode === 'repeat-one' ? 'repeat-once' : 'repeat';
      const label = state.mode === 'shuffle' ? '随机播放' : state.mode === 'repeat-one' ? '单曲循环' : '顺序播放';
      for (const button of actionButtons.filter(node => node.dataset?.musicAction === 'mode')) {
        const icon = button.querySelector?.('.ph');
        if (icon) icon.className = `ph ph-${iconName}`;
        button.setAttribute('aria-label', `播放模式：${label}`);
        button.classList?.toggle('is-active', state.mode !== 'order');
      }
    }

    function renderState() {
      if (destroyed) return;
      const track = currentTrack();
      titleNodes.forEach(node => { node.textContent = track?.title || '等待选择'; });
      artistNodes.forEach(node => { node.textContent = track?.artist || '—'; });
      coverNodes.forEach(node => { node.src = track?.cover || fallbackCover; });
      sourceButtons.forEach(button => {
        const selected = button.dataset.musicSource === state.sourceId;
        button.setAttribute('aria-selected', String(selected));
        button.setAttribute('tabindex', selected ? '0' : '-1');
        if (selected) queuePanel?.setAttribute('aria-labelledby', button.getAttribute('id'));
      });
      dock?.classList.toggle('is-minimized', state.minimized);
      dock?.classList.toggle('is-closed', state.closed);
      document?.documentElement?.classList?.toggle('music-dock-closed', state.closed);
      document?.documentElement?.classList?.toggle('music-dock-minimized', state.minimized);
      if (audio) {
        audio.volume = state.volume;
        audio.muted = state.volume === 0;
      }
      renderVolume();
      renderMode();
    }

    function recordPlayable(track) {
      if (destroyed || !track?.id) return;
      const normalized = normalizeStoredTrack({ version: 1, track });
      if (!normalized) return;
      const history = readHistory(storage);
      const tracks = [normalized, ...history.filter(item => item.id !== normalized.id)].slice(0, 50);
      writeStorage(HISTORY_KEY, tracks.map(item => ({ version: 1, track: item })));
      rebuildHistory(tracks);
    }

    function rebuildHistory(tracks = readHistory(storage)) {
      const historySource = sourceById.get('playable');
      if (!historySource || destroyed) return;
      historySource.tracks = tracks;
    }

    function appendText(parent, tagName, text) {
      const node = document.createElement(tagName);
      node.textContent = text;
      parent.append(node);
      return node;
    }

    function renderQueue() {
      if (!queueList || destroyed) return;
      const unavailable = currentUnavailable();
      const rows = currentTracks().map((track, index) => {
        const row = document.createElement('li');
        row.dataset.musicTrackId = track.id;
        row.dataset.musicTrackIndex = String(index);
        row.classList.toggle('is-unavailable', unavailable.has(index));
        const copy = document.createElement('span');
        appendText(copy, 'strong', track.title);
        appendText(copy, 'small', track.artist);
        row.append(copy);
        const attribution = document.createElement('span');
        attribution.classList.toggle('music-track-attribution', true);
        if (track.sourceUrl) {
          const link = appendText(attribution, 'a', '来源');
          link.setAttribute('href', track.sourceUrl);
          link.setAttribute('target', '_blank');
          link.setAttribute('rel', 'noopener noreferrer');
        }
        if (track.licenseName) appendText(attribution, 'span', track.licenseName);
        row.append(attribution);
        return row;
      });
      queueList.replaceChildren(...rows);
    }

    function compatibilityFailure(track) {
      currentUnavailable().add(state.trackIndex);
      markUnavailable(track, '浏览器不支持');
      setStatus(`当前浏览器不支持 ${track.mime}，请切换曲目`);
      renderState();
    }

    function markUnavailable(track, reason) {
      const row = [...(queueList?.children || [])].find(node => node.dataset?.musicTrackId === track?.id);
      row?.classList.toggle('is-unavailable', true);
      row?.setAttribute('aria-label', `${track?.title || '当前曲目'} · ${reason}`);
    }

    function assignTrack() {
      if (destroyed) return false;
      const track = currentTrack();
      if (!audio || !track) {
        if (audio) audio.removeAttribute('src');
        renderState();
        renderQueue();
        setStatus('当前歌单暂无可播放曲目');
        return false;
      }
      renderState();
      renderQueue();
      if (track.mime && !audio.canPlayType(track.mime)) {
        audio.removeAttribute('src');
        audio.src = '';
        compatibilityFailure(track);
        const next = core.nextPlaybackIndex(state, currentTracks().length, currentUnavailable(), Math.random());
        if (next >= 0 && next !== state.trackIndex) {
          state.trackIndex = next;
          persist();
          return assignTrack();
        }
        return false;
      }
      audio.src = track.url;
      pendingSeek = state.currentTime;
      setStatus('点击播放');
      persist();
      return true;
    }

    async function loadRemoteSource(source) {
      if (destroyed) return [];
      if (source.tracks.length) return source.tracks;
      if (!loadingSource) {
        setStatus('歌单加载中');
        const endpoint = `/api/music/playlist?source=${encodeURIComponent(source.id)}&id=${encodeURIComponent(source.playlistId)}`;
        playlistController = new AbortController();
        loadingSource = fetcher(endpoint, { headers: { accept: 'application/json' }, signal: playlistController.signal })
          .then(async response => {
            if (destroyed) return [];
            if (!response.ok) throw new Error('playlist unavailable');
            const payload = await response.json();
            if (destroyed) return [];
            if (payload?.sourceId !== source.id || !Array.isArray(payload.tracks) || !payload.tracks.length) throw new Error('playlist unavailable');
            source.tracks = payload.tracks;
            return source.tracks;
          })
          .finally(() => {
            loadingSource = null;
            playlistController = null;
          });
      }
      return loadingSource;
    }

    async function ensureSource(source) {
      if (destroyed) return [];
      if (source?.kind === 'qq') await loadRemoteSource(source);
      if (source?.kind === 'history') rebuildHistory();
      return source?.tracks || [];
    }

    async function selectSource(id) {
      if (destroyed) return false;
      const source = sourceById.get(id);
      if (!source) return false;
      state.wantsPlayback = false;
      if (audio && !audio.paused) audio.pause();
      state.sourceId = id;
      state.trackIndex = 0;
      state.currentTime = 0;
      audio?.removeAttribute('src');
      audio?.load?.();
      state = core.normalizeMusicState(state, sourceLengths());
      renderState();
      renderQueue();
      persist();
      try {
        await ensureSource(source);
      } catch (_error) {
        if (destroyed) return false;
        setStatus('歌单暂时无法加载，请稍后重试');
        return false;
      }
      if (destroyed) return false;
      state = core.normalizeMusicState(state, sourceLengths());
      assignTrack();
      return true;
    }

    async function ensureCurrentSourceForPlayback() {
      try {
        await ensureSource(currentSource());
      } catch (_error) {
        if (destroyed) return false;
        state.wantsPlayback = false;
        persist();
        setStatus('歌单暂时无法加载，请稍后重试');
        return false;
      }
      if (destroyed) return false;
      state = core.normalizeMusicState(state, sourceLengths());
      if (!currentTrack() || !assignTrack()) {
        state.wantsPlayback = false;
        persist();
        return false;
      }
      return true;
    }

    function selectTrack(index) {
      if (destroyed) return false;
      const tracks = currentTracks();
      if (!tracks.length || !Number.isInteger(index)) return false;
      if (audio && !audio.paused) audio.pause();
      state.trackIndex = Math.min(Math.max(index, 0), tracks.length - 1);
      state.currentTime = 0;
      return assignTrack();
    }

    async function play() {
      if (destroyed) return false;
      state.wantsPlayback = true;
      persist();
      if (!currentTrack() && !(await ensureCurrentSourceForPlayback())) return false;
      if (!audio?.src && !assignTrack()) {
        state.wantsPlayback = false;
        persist();
        return false;
      }
      setStatus('连接音源中');
      try {
        await audio.play();
        if (destroyed) return false;
        state.wantsPlayback = true;
        persist();
        return true;
      } catch (error) {
        if (error?.name === 'NotAllowedError') {
          // Keep the playback intent so the next page navigation retries the resume.
          setPlaying(false);
          setStatus('点击播放');
          persist();
          return false;
        }
        state.wantsPlayback = false;
        persist();
        setPlaying(false);
        setStatus('播放暂时不可用');
        return false;
      }
    }

    function pause() {
      if (destroyed) return;
      state.wantsPlayback = false;
      audio?.pause();
      persist();
    }

    function move(direction) {
      if (destroyed) return false;
      const next = core.adjacentPlayableIndex(state.trackIndex, currentTracks().length, direction, currentUnavailable());
      if (next < 0) return false;
      const resume = state.wantsPlayback;
      selectTrack(next);
      if (resume) play();
      return true;
    }

    function handleError() {
      if (destroyed) return;
      const unavailable = currentUnavailable();
      markUnavailable(currentTrack(), '音源不可播放');
      unavailable.add(state.trackIndex);
      const next = core.nextPlaybackIndex(state, currentTracks().length, unavailable, Math.random());
      if (next < 0) {
        state.wantsPlayback = false;
        setPlaying(false);
        setStatus('当前歌单没有可播放曲目，请切换歌单');
        persist();
        return;
      }
      state.trackIndex = next;
      state.currentTime = 0;
      assignTrack();
      if (state.wantsPlayback) play();
    }

    function handleAction(action) {
      if (destroyed) return false;
      if (action === 'toggle') return audio?.paused ? play() : pause();
      if (action === 'previous') return move(-1);
      if (action === 'next') return move(1);
      if (action === 'mode') {
        const modes = ['order', 'shuffle', 'repeat-one'];
        state.mode = modes[(modes.indexOf(state.mode) + 1) % modes.length];
        setStatus(state.mode === 'shuffle' ? '随机播放' : state.mode === 'repeat-one' ? '单曲循环' : '顺序播放');
      }
      if (action === 'mute') {
        if (audio.muted || state.volume === 0) {
          state.volume = volumeBeforeMute;
          audio.muted = false;
        } else {
          volumeBeforeMute = state.volume || audio.volume || 1;
          state.volume = 0;
          audio.muted = true;
        }
      }
      if (action === 'minimize') state.minimized = !state.minimized;
      if (action === 'expand') state.minimized = false;
      if (action === 'close') {
        state.closed = true;
        if (isInnerPage) { try { root.sessionStorage?.removeItem(INNER_OPEN_KEY); } catch (_error) { /* ignore */ } }
      }
      if (action === 'restore') {
        state.closed = false;
        state.minimized = false;
        if (isInnerPage) { try { root.sessionStorage?.setItem(INNER_OPEN_KEY, '1'); } catch (_error) { /* ignore */ } }
      }
      persist();
      renderState();
      return true;
    }

    function onClick(event) {
      if (destroyed) return;
      const sourceButton = event.target?.closest?.('[data-music-source]');
      if (sourceButton) { selectSource(sourceButton.dataset.musicSource); return; }
      const trackRow = event.target?.closest?.('[data-music-track-index]');
      if (trackRow) {
        if (selectTrack(Number.parseInt(trackRow.dataset.musicTrackIndex, 10))) play();
        return;
      }
      const actionButton = event.target?.closest?.('[data-music-action]');
      if (actionButton) handleAction(actionButton.dataset.musicAction);
    }

    function onLoadedMetadata() {
      if (destroyed) return;
      if (pendingSeek > 0 && Number.isFinite(audio.duration)) audio.currentTime = Math.min(pendingSeek, audio.duration);
      pendingSeek = 0;
    }

    function onVolumeInput(event) {
      if (destroyed || !audio) return;
      const value = Math.min(100, Math.max(0, Number(event?.target?.value) || 0)) / 100;
      state.volume = value;
      audio.volume = value;
      audio.muted = value === 0;
      if (value > 0) volumeBeforeMute = value;
      persist();
      renderVolume();
    }

    function onTimeUpdate() { if (!destroyed) { state.currentTime = audio.currentTime; persist(); } }
    function onVolumeChange() { if (!destroyed && !audio.muted) { state.volume = audio.volume; persist(); } }
    function onPlay() { if (!destroyed) { setPlaying(true); setStatus('正在播放'); recordPlayable(currentTrack()); } }
    function onPause() { if (!destroyed && !audio.ended) { setPlaying(false); setStatus('已暂停'); } }
    function onEnded() {
      if (destroyed) return;
      const next = core.nextPlaybackIndex(state, currentTracks().length, currentUnavailable(), Math.random());
      if (next < 0) return;
      state.trackIndex = next;
      state.currentTime = 0;
      assignTrack();
      if (state.wantsPlayback) play();
    }

    async function init() {
      if (destroyed || initialized || !dock || !audio || !core) return false;
      initialized = true;
      const stored = parseJson(storage?.getItem(STATE_KEY) || '{}', {});
      rebuildHistory();
      state = core.normalizeMusicState(stored, sourceLengths());
      if (isInnerPage) {
        let innerOpen = false;
        try { innerOpen = root.sessionStorage?.getItem(INNER_OPEN_KEY) === '1'; } catch (_error) { innerOpen = false; }
        state.closed = !innerOpen;
        if (state.closed) state.minimized = false;
      }
      if (state.volume > 0) volumeBeforeMute = state.volume;
      document.addEventListener('click', onClick);
      volumeInput?.addEventListener?.('input', onVolumeInput);
      audio.addEventListener('loadedmetadata', onLoadedMetadata);
      audio.addEventListener('timeupdate', onTimeUpdate);
      audio.addEventListener('volumechange', onVolumeChange);
      audio.addEventListener('play', onPlay);
      audio.addEventListener('pause', onPause);
      audio.addEventListener('ended', onEnded);
      audio.addEventListener('error', handleError);
      renderState();
      const restored = { ...state };
      try {
        await ensureSource(currentSource());
      } catch (_error) {
        if (destroyed) return false;
        setStatus('歌单暂时无法加载，请稍后重试');
      }
      if (destroyed) return false;
      state = core.normalizeMusicState(restored, sourceLengths());
      assignTrack();
      state.wantsPlayback = restored.wantsPlayback;
      persist();
      if (state.wantsPlayback) {
        const resumed = await play();
        if (!resumed && !destroyed) {
          // Autoplay was blocked; resume on the visitor's next interaction with the page.
          const retry = () => { if (!destroyed && state.wantsPlayback && audio?.paused) play(); };
          document.addEventListener('pointerdown', retry, { once: true });
          document.addEventListener('keydown', retry, { once: true });
        }
      }
      return true;
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      playlistController?.abort();
      document.removeEventListener('click', onClick);
      volumeInput?.removeEventListener?.('input', onVolumeInput);
      audio?.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio?.removeEventListener('timeupdate', onTimeUpdate);
      audio?.removeEventListener('volumechange', onVolumeChange);
      audio?.removeEventListener('play', onPlay);
      audio?.removeEventListener('pause', onPause);
      audio?.removeEventListener('ended', onEnded);
      audio?.removeEventListener('error', handleError);
      audio?.pause();
      audio?.removeAttribute('src');
      audio?.load?.();
    }

    return { init, destroy, snapshot: () => ({ ...state }), selectSource, selectTrack, play, pause };
  }

  let pageController;
  function init() {
    if (!pageController && typeof window !== 'undefined') pageController = createMusicController(window);
    return pageController?.init();
  }

  if (typeof window !== 'undefined' && window.document) {
    if (!window.__urioshMusicBooted) {
      window.__urioshMusicBooted = true;
      if (window.document.readyState === 'loading') window.document.addEventListener('DOMContentLoaded', init, { once: true });
      else init();
    }
  }

  return { createMusicController, init };
}));
