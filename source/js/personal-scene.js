(function personalSceneFactory(root, factory) {
  'use strict';

  const client = factory();
  if (typeof module === 'object' && module.exports) module.exports = client;
  if (root?.document) client.init(root);
}(typeof window !== 'undefined' ? window : globalThis, function createPersonalSceneClient() {
  'use strict';

  function buildSceneUrls(dateKey) {
    const encodedDate = encodeURIComponent(dateKey);
    return {
      apiUrl: `/api/daily-scene?date=${encodedDate}`,
      downloadUrl: `/api/daily-scene/download?date=${encodedDate}`
    };
  }

  function downloadName(url) {
    const pathname = String(url || '').split(/[?#]/, 1)[0];
    return pathname.split('/').filter(Boolean).at(-1) || 'daily-scene';
  }

  function fallbackAssetState(imageUrl) {
    return { imageUrl, downloadUrl: imageUrl, downloadName: downloadName(imageUrl) };
  }

  function sceneAssetState(scene, datedDownloadUrl) {
    if (scene.isFallback) return fallbackAssetState(scene.originalUrl);
    return { imageUrl: scene.previewUrl, downloadUrl: datedDownloadUrl, downloadName: '' };
  }

  function init(root) {
    const { document } = root;
    const gallery = document.querySelector('[data-scene-gallery]');
    const core = root.PersonalDesktopCore;
    if (!gallery || !core) return;

    const image = gallery.querySelector('[data-scene-full]');
    const status = gallery.querySelector('.scene-gallery-status');
    const title = gallery.querySelector('[data-scene-title]');
    const description = gallery.querySelector('[data-scene-description]');
    const artist = gallery.querySelector('[data-scene-artist]');
    const license = gallery.querySelector('[data-scene-license]');
    const dimensions = gallery.querySelector('[data-scene-dimensions]');
    const date = gallery.querySelector('[data-scene-date]');
    const download = gallery.querySelector('[data-scene-download]');
    const source = gallery.querySelector('[data-scene-source]');
    const initialImageUrl = image.getAttribute('src');
    const initialImageTitle = image.alt;
    const requestedDate = new URLSearchParams(root.location.search).get('date');

    function validDateKey(value) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
      const parsed = new Date(`${value}T00:00:00+08:00`);
      return !Number.isNaN(parsed.getTime()) && core.formatDateKey(parsed, 'Asia/Shanghai') === value;
    }

    function safeRemoteUrl(value) {
      try { return new URL(value).protocol === 'https:'; } catch (_error) { return false; }
    }

    function setLink(link, href) {
      if (safeRemoteUrl(href)) link.href = href;
      else link.removeAttribute('href');
    }

    function finish(message) {
      gallery.setAttribute('aria-busy', 'false');
      status.textContent = message;
    }

    function setDownload(state) {
      download.href = state.downloadUrl;
      if (state.downloadName) download.setAttribute('download', state.downloadName);
      else download.removeAttribute('download');
    }

    function showFallback(dateKey, scene = {}) {
      const imageUrl = scene.originalUrl || initialImageUrl;
      const fallbackTitle = scene.title || initialImageTitle;
      const state = fallbackAssetState(imageUrl);
      image.src = state.imageUrl;
      image.alt = fallbackTitle;
      setDownload(state);
      date.textContent = dateKey;
      title.textContent = fallbackTitle;
      description.textContent = scene.description || '当前显示站内本地备用图片。';
      artist.textContent = '本地备用图片';
      license.textContent = '本地备用图片';
      license.removeAttribute('href');
      dimensions.textContent = '—';
      download.querySelector('span').textContent = '下载备用原图';
      source.hidden = true;
      source.removeAttribute('href');
      finish('网络不可用，已显示本地备用图片');
    }

    function preload(url) {
      const nextImage = new root.Image();
      nextImage.src = url;
      if (typeof nextImage.decode === 'function') return nextImage.decode();
      if (nextImage.complete) return Promise.resolve();
      return new Promise((resolve, reject) => {
        nextImage.addEventListener('load', resolve, { once: true });
        nextImage.addEventListener('error', reject, { once: true });
      });
    }

    const dateKey = validDateKey(requestedDate)
      ? requestedDate
      : core.formatDateKey(new Date(), 'Asia/Shanghai');
    const { apiUrl, downloadUrl } = buildSceneUrls(dateKey);
    download.href = downloadUrl;
    date.textContent = dateKey;

    return root.fetch(apiUrl)
    .then(response => {
      if (!response.ok) throw new Error('Daily scene request failed');
      return response.json();
    })
    .then(payload => {
      const scene = core.normalizeDailyScenePayload(payload);
      if (!scene) throw new Error('Invalid daily scene payload');
      const state = sceneAssetState(scene, downloadUrl);
      return preload(state.imageUrl).then(() => ({ scene, state }));
    })
    .then(({ scene, state }) => {
      image.src = state.imageUrl;
      image.alt = scene.title;
      setDownload(state);
      title.textContent = scene.title;
      description.textContent = scene.description || scene.title;
      artist.textContent = scene.artist || 'Wikimedia Commons contributor';
      dimensions.textContent = scene.width && scene.height ? `${scene.width} × ${scene.height} px` : '—';
      date.textContent = scene.date;

      if (scene.isFallback) {
        showFallback(scene.date, scene);
        return;
      }

      download.querySelector('span').textContent = '下载高清原图';
      license.textContent = scene.licenseName || '许可信息请见来源页';
      setLink(license, scene.licenseUrl);
      if (safeRemoteUrl(scene.sourcePage)) {
        source.href = scene.sourcePage;
        source.hidden = false;
      } else {
        source.hidden = true;
        source.removeAttribute('href');
      }
      finish('已载入 Wikimedia 每日图片');
    })
    .catch(() => showFallback(dateKey));
  }

  return { buildSceneUrls, fallbackAssetState, sceneAssetState, init };
}));
