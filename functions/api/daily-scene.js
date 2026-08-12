import { beijingDateKey, isValidDateKey, resolveDailyScene } from './_daily-scene.js';

const headers = cacheControl => ({
  'content-type': 'application/json; charset=utf-8',
  'cache-control': cacheControl,
  'x-content-type-options': 'nosniff'
});

export async function onRequestGet({ request, data }) {
  const requested = new URL(request.url).searchParams.get('date');
  const date = requested || beijingDateKey();
  if (!isValidDateKey(date)) return new Response(JSON.stringify({ error: 'invalid_date' }), { status: 400, headers: headers('no-store') });
  const scene = await resolveDailyScene(date, data?.fetch || fetch);
  return new Response(JSON.stringify(scene), { status: 200, headers: headers('public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400') });
}
