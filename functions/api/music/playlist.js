const SOURCES = { qq: 'tencent', netease: 'netease', 'netease-rising': 'netease', 'netease-new': 'netease' };
const UPSTREAMS = [
  'https://api.i-meto.com/meting/api',
  'https://api.injahow.cn/meting/'
];
const DEFAULT_TIMEOUT_MS = 6000;

function isHttpsUrl(value) {
  try {
    return new URL(String(value || '')).protocol === 'https:';
  } catch (_error) {
    return false;
  }
}

function string(value) {
  return String(value || '').trim();
}

function normalizePlaylistPayload(payload) {
  if (!Array.isArray(payload)) return [];
  return payload.map((track, index) => {
    const url = string(track?.url);
    if (!isHttpsUrl(url)) return null;
    const title = string(track?.title || track?.name);
    const artist = string(track?.artist || track?.author);
    if (!title || !artist) return null;
    const cover = string(track?.cover || track?.pic);
    const sourceUrl = string(track?.sourceUrl || track?.source_url);
    return {
      id: string(track?.id || track?.songmid || track?.mid) || `track-${index}`,
      title,
      artist,
      url,
      cover: isHttpsUrl(cover) ? cover : '',
      mime: string(track?.mime),
      sourceUrl: isHttpsUrl(sourceUrl) ? sourceUrl : '',
      licenseName: string(track?.licenseName || track?.license_name)
    };
  }).filter(Boolean);
}

function json(sourceId, tracks, status, cacheControl) {
  return new Response(JSON.stringify({ sourceId, tracks }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff'
    }
  });
}

function timeoutAfter(timeoutMs, controller) {
  let timer;
  let expired = false;
  const promise = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      expired = true;
      controller.abort();
      const error = new Error('playlist timeout');
      error.name = 'TimeoutError';
      reject(error);
    }, timeoutMs);
  });
  return { promise, expired: () => expired, clear: () => clearTimeout(timer) };
}

export async function onRequestGet({ request, data }) {
  const params = new URL(request.url).searchParams;
  const source = params.get('source') || '';
  const id = params.get('id') || '';
  if (!SOURCES[source] || !/^\d{1,20}$/.test(id)) return json(source || '', [], 400, 'no-store');

  const timeoutMs = Number.isFinite(data?.timeoutMs) && data.timeoutMs > 0 ? data.timeoutMs : DEFAULT_TIMEOUT_MS;
  const fetcher = data?.fetch || fetch;
  let timedOut = false;

  for (const baseUrl of UPSTREAMS) {
    const upstream = new URL(baseUrl);
    upstream.search = new URLSearchParams({ server: SOURCES[source], type: 'playlist', id }).toString();
    const controller = new AbortController();
    const deadline = timeoutAfter(timeoutMs, controller);

    try {
      const tracks = await Promise.race([
        (async () => {
          const response = await fetcher(upstream, {
            headers: { accept: 'application/json' },
            signal: controller.signal
          });
          if (!response.ok) throw new Error('playlist upstream failed');
          return normalizePlaylistPayload(await response.json());
        })(),
        deadline.promise
      ]);
      if (tracks.length) return json(source, tracks, 200, 'public, max-age=300');
    } catch (error) {
      timedOut ||= deadline.expired() || error?.name === 'TimeoutError';
    } finally {
      deadline.clear();
      controller.abort();
    }
  }

  return json(source, [], timedOut ? 504 : 502, 'no-store');
}
