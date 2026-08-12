import { beijingDateKey, downloadFilename, isValidDateKey, resolveDailyScene } from '../_daily-scene.js';

export async function onRequestGet({ request, data }) {
  const requested = new URL(request.url).searchParams.get('date');
  const date = requested || beijingDateKey();
  if (!isValidDateKey(date)) {
    return new Response(JSON.stringify({ error: 'invalid_date' }), {
      status: 400,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }
    });
  }

  const fetcher = data?.fetch || fetch;
  const scene = await resolveDailyScene(date, fetcher);
  const originalUrl = new URL(scene.originalUrl, request.url);
  if (scene.isFallback) return Response.redirect(originalUrl, 302);

  try {
    const imageResponse = await fetcher(scene.originalUrl);
    if (!imageResponse.ok) return Response.redirect(originalUrl, 302);
    const upstreamType = imageResponse.headers.get('content-type') || '';
    const contentType = /^image\/[a-z0-9.+-]+(?:\s*;.*)?$/i.test(upstreamType) ? upstreamType : 'application/octet-stream';
    return new Response(imageResponse.body, {
      status: 200,
      headers: {
        'content-type': contentType,
        'content-disposition': `attachment; filename="${downloadFilename(scene)}"`,
        'cache-control': 'public, max-age=3600',
        'x-content-type-options': 'nosniff'
      }
    });
  } catch {
    return Response.redirect(originalUrl, 302);
  }
}
