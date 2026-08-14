const API = 'https://commons.wikimedia.org/w/api.php';
const USER_AGENT = 'UrioshBlog/1.0 (https://uriosh.com; personal blog daily scene widget)';
const RASTER_FILE = /\.(?:jpe?g|png|webp)$/i;
const REMOTE_HOSTS = new Set(['upload.wikimedia.org', 'commons.wikimedia.org', 'creativecommons.org']);
const FALLBACKS = [
  ['/img/personal-desktop/today-scene.webp', '雾色山湖与松林'],
  ['/img/personal-desktop/today-scene-forest.webp', '薄雾中的松林溪流'],
  ['/img/personal-desktop/today-scene-valley.webp', '通往山谷的安静小路']
];

const METADATA_FIELDS = 'ImageDescription|Artist|LicenseShortName|LicenseUrl';
const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const UPSTREAM_TIMEOUT_MS = 8000;
const DAY = 24 * 60 * 60 * 1000;

export function beijingDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(date);
  const value = type => parts.find(part => part.type === type)?.value || '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function cleanText(value) {
  return String(value || '')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|lt|gt|quot|#39);|&#(\d+);|&#x([\da-f]+);/gi, (_, named, decimal, hexadecimal) => {
      if (named) return ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[named.toLowerCase()];
      const code = Number.parseInt(decimal || hexadecimal, hexadecimal ? 16 : 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function safeRemoteUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' && REMOTE_HOSTS.has(url.hostname) ? url.href : '';
  } catch {
    return '';
  }
}

function titleFromFile(file) {
  return cleanText(String(file || '').replace(/^File:/i, '').replace(RASTER_FILE, '').replace(/_/g, ' '));
}

function extensionFromFile(file) {
  return String(file || '').match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase() || '';
}

function metadataValue(metadata, name) {
  return cleanText(metadata?.[name]?.value);
}

function rawMetadataValue(metadata, name) {
  const entry = Array.isArray(metadata) ? metadata.find(item => item?.name === name) : null;
  return entry?.value;
}

function isSupportedStaticRaster(info, file) {
  const mime = String(info?.mime || '').toLowerCase();
  const expectedMime = ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' })[extensionFromFile(file)];
  const animated = rawMetadataValue(info?.metadata, 'animated') === true;
  const frameCount = Number(rawMetadataValue(info?.metadata, 'frameCount'));
  return info?.mediatype === 'BITMAP'
    && IMAGE_MIMES.has(mime)
    && mime === expectedMime
    && !animated
    && !(Number.isFinite(frameCount) && frameCount > 1);
}

export async function fetchWithTimeout(fetcher, input, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  const controller = new AbortController();
  let timer;
  let reader;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
  };
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      const error = new Error('upstream_timeout');
      controller.abort(error);
      reject(error);
    }, timeoutMs);
  });
  try {
    const response = await Promise.race([fetcher(input, { signal: controller.signal, headers: { 'user-agent': USER_AGENT, accept: 'application/json' } }), timeout]);
    if (!response?.body) {
      finish();
      return response;
    }
    reader = response.body.getReader();
    const body = new ReadableStream({
      async pull(streamController) {
        try {
          const result = await Promise.race([reader.read(), timeout]);
          if (result.done) {
            finish();
            streamController.close();
          } else {
            streamController.enqueue(result.value);
          }
        } catch (error) {
          finish();
          streamController.error(error);
          await reader.cancel(error).catch(() => {});
        }
      },
      async cancel(reason) {
        finish();
        controller.abort(reason);
        await reader.cancel(reason);
      }
    });
    return new Response(body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers
    });
  } catch (error) {
    finish();
    throw error;
  }
}

function apiUrl(params) {
  const url = new URL(API);
  url.search = new URLSearchParams({ format: 'json', formatversion: '2', ...params }).toString();
  return url;
}

function normalizedDateKey(dateKey) {
  return isValidDateKey(dateKey) ? dateKey : beijingDateKey();
}

export function fallbackScene(dateKey) {
  dateKey = normalizedDateKey(dateKey);
  const [year, month, day] = dateKey.split('-').map(Number);
  const index = Math.floor(Date.UTC(year, month - 1, day) / DAY) % FALLBACKS.length;
  const [url, title] = FALLBACKS[(index + FALLBACKS.length) % FALLBACKS.length];
  return {
    date: dateKey,
    title,
    description: title,
    artist: '本地备用图片',
    licenseName: '本地备用图片',
    licenseUrl: '',
    sourcePage: '',
    previewUrl: url,
    originalUrl: url,
    width: null,
    height: null,
    isFallback: true
  };
}

export async function resolveDailyScene(dateKey, fetcher, timeoutMs = UPSTREAM_TIMEOUT_MS) {
  if (!isValidDateKey(dateKey)) return fallbackScene(dateKey);
  try {
    const templateResponse = await fetchWithTimeout(fetcher, apiUrl({ action: 'query', prop: 'images', titles: `Template:Potd/${dateKey}` }), timeoutMs);
    if (!templateResponse?.ok) {
      await templateResponse?.body?.cancel();
      return fallbackScene(dateKey);
    }
    const template = (await templateResponse.json())?.query?.pages?.[0];
    const file = template?.images?.[0]?.title;
    if (!RASTER_FILE.test(file || '')) return fallbackScene(dateKey);

    const imageResponse = await fetchWithTimeout(fetcher, apiUrl({
      action: 'query', prop: 'imageinfo', titles: file, iiprop: 'url|size|mime|mediatype|metadata|extmetadata',
      iiurlwidth: '1600', iiextmetadata: METADATA_FIELDS
    }), timeoutMs);
    if (!imageResponse?.ok) {
      await imageResponse?.body?.cancel();
      return fallbackScene(dateKey);
    }
    const image = (await imageResponse.json())?.query?.pages?.[0];
    const info = image?.imageinfo?.[0];
    const previewUrl = safeRemoteUrl(info?.thumburl);
    const originalUrl = safeRemoteUrl(info?.url);
    const sourcePage = safeRemoteUrl(info?.descriptionurl);
    if (!info || !isSupportedStaticRaster(info, file) || !previewUrl || !originalUrl || !sourcePage) return fallbackScene(dateKey);

    const metadata = info.extmetadata;
    const title = titleFromFile(image?.title || file);
    if (!title) return fallbackScene(dateKey);
    const licenseUrl = metadataValue(metadata, 'LicenseUrl');
    return {
      date: dateKey,
      title,
      description: metadataValue(metadata, 'ImageDescription'),
      artist: metadataValue(metadata, 'Artist') || 'Wikimedia Commons contributor',
      licenseName: metadataValue(metadata, 'LicenseShortName') || '许可信息请见来源页',
      licenseUrl: licenseUrl && safeRemoteUrl(licenseUrl),
      sourcePage,
      previewUrl,
      originalUrl,
      width: Number(info.width) || null,
      height: Number(info.height) || null,
      isFallback: false
    };
  } catch {
    return fallbackScene(dateKey);
  }
}

export function downloadFilename(scene) {
  const date = isValidDateKey(scene?.date) ? scene.date : beijingDateKey();
  const slug = cleanText(scene?.title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'image';
  const pathname = new URL(String(scene?.originalUrl || ''), 'https://example.invalid').pathname;
  const extension = pathname.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  return `uriosh-daily-scene-${date}-${slug}.${RASTER_FILE.test(`x.${extension}`) ? extension : 'jpg'}`;
}
