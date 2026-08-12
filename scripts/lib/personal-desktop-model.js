'use strict';

const DEFAULT_COVER = '/img/personal-desktop/article-pen.webp';

function toArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value.toArray === 'function') return value.toArray();
  if (Array.isArray(value.data)) return value.data;
  return [];
}

function encodePath(path) {
  const segments = String(path || '')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .map(segment => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch (_error) {
        return encodeURIComponent(segment);
      }
    });

  return `/${segments.join('/')}/`;
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const get = type => parts.find(part => part.type === type)?.value || '';
  return `${get('year')}.${get('month')}.${get('day')}`;
}

function normalizeExternalLink(link = {}) {
  const normalized = {
    label: String(link.label || ''),
    url: String(link.url || '').trim(),
    enabled: Boolean(String(link.url || '').trim())
  };

  if (link.icon) normalized.icon = String(link.icon);
  return normalized;
}

function normalizePost(post) {
  const categories = toArray(post.categories);
  return {
    title: String(post.title || '未命名文章'),
    path: encodePath(post.path),
    date: formatDate(post.date),
    timestamp: new Date(post.date || 0).getTime() || 0,
    category: categories[0]?.name ? String(categories[0].name) : '记录',
    cover: String(post.cover || DEFAULT_COVER)
  };
}

function isLocalAsset(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//');
}

function isHttpsUrl(value) {
  try {
    return new URL(String(value || '')).protocol === 'https:';
  } catch (_error) {
    return false;
  }
}

function normalizeMusic(value = {}) {
  const playlistId = String(value.playlist_id || '').trim();
  const shareUrl = String(value.share_url || '').trim();
  if (
    value.provider !== 'qq'
    || !/^\d{6,20}$/.test(playlistId)
    || !isHttpsUrl(shareUrl)
    || !isLocalAsset(value.cover)
  ) return null;

  return {
    provider: 'qq',
    playlistId,
    shareUrl,
    title: String(value.title || 'QQ 音乐歌单'),
    songTitle: String(value.song_title || ''),
    artist: String(value.artist || ''),
    cover: value.cover
  };
}

function buildHomeModel({ posts, config = {}, data = {}, now = new Date() }) {
  const publishedPosts = toArray(posts)
    .filter(post => post && post.published !== false && post.draft !== true)
    .map(normalizePost)
    .sort((left, right) => right.timestamp - left.timestamp);

  const music = normalizeMusic(data.music);

  return {
    site: {
      title: String(config.title || 'Uriosh'),
      url: String(config.url || '')
    },
    identity: {
      name: String(data.identity?.name || config.title || 'Uriosh'),
      status: String(data.identity?.status || '持续记录中'),
      heading: String(data.identity?.heading || '你好，我是 Uriosh。'),
      summary: String(data.identity?.summary || '记录研究、构建与生活。'),
      location: String(data.identity?.location || '北京')
    },
    routes: { ...(data.routes || {}) },
    social: toArray(data.social).map(normalizeExternalLink),
    scenes: toArray(data.scenes).map(scene => ({
      src: String(scene.src || ''),
      alt: String(scene.alt || '')
    })).filter(scene => isLocalAsset(scene.src)),
    projects: toArray(data.projects).map(project => ({
      name: String(project.name || ''),
      href: String(project.href || ''),
      image: String(project.image || '')
    })),
    moments: toArray(data.moments).map(moment => ({
      src: String(moment.src || ''),
      alt: String(moment.alt || '')
    })),
    music,
    latest: publishedPosts[0] || null,
    articlePaths: publishedPosts.map(post => post.path),
    generatedAt: now.toISOString()
  };
}

module.exports = {
  buildHomeModel,
  normalizeExternalLink
};
