import { beijingDateKey, isValidDateKey, resolveDailyScene } from './_daily-scene.js';

const headers = cacheControl => ({
  'content-type': 'application/json; charset=utf-8',
  'cache-control': cacheControl,
  'x-content-type-options': 'nosniff'
});

export async function onRequestGet(context) {
  const { request, data } = context;
  const requestUrl = new URL(request.url);
  const requested = requestUrl.searchParams.get('date');
  const date = requested || beijingDateKey();
  if (!isValidDateKey(date)) return new Response(JSON.stringify({ error: 'invalid_date' }), { status: 400, headers: headers('no-store') });

  const cache = data?.cache || globalThis.caches?.default;
  const cacheKey = new Request(`${requestUrl.origin}/api/daily-scene?date=${encodeURIComponent(date)}`);
  const cached = cache && await cache.match(cacheKey);
  if (cached) return cached;

  const scene = await resolveDailyScene(date, data?.fetch || fetch, data?.timeoutMs);
  const response = new Response(JSON.stringify(scene), { status: 200, headers: headers('public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400') });
  if (cache && context.waitUntil) context.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}
