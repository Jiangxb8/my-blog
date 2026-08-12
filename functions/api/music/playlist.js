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

function json(payload, status, cacheControl) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl
    }
  });
}

export async function onRequestGet({ request, data }) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!/^\d{1,20}$/.test(id)) return json([], 400, 'no-store');

  const upstream = new URL('https://api.injahow.cn/meting/');
  upstream.search = new URLSearchParams({ server: 'tencent', type: 'playlist', id }).toString();

  try {
    const fetcher = data?.fetch || fetch;
    const response = await fetcher(upstream, { headers: { accept: 'application/json' } });
    if (!response.ok) return json([], 502, 'no-store');
    const tracks = normalizePlaylistPayload(await response.json());
    return json(tracks, tracks.length ? 200 : 502, tracks.length ? 'public, max-age=300' : 'no-store');
  } catch (_error) {
    return json([], 502, 'no-store');
  }
}
