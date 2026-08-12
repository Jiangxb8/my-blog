import { beijingDateKey, downloadFilename, fetchWithTimeout, isValidDateKey, resolveDailyScene } from '../_daily-scene.js';

const MIME_BY_EXTENSION = new Map([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp']
]);

function expectedContentType(url) {
  const extension = new URL(url).pathname.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  return MIME_BY_EXTENSION.get(extension) || '';
}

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
  const timeoutMs = data?.timeoutMs;
  const scene = await resolveDailyScene(date, fetcher, timeoutMs);
  const originalUrl = new URL(scene.originalUrl, request.url);
  if (scene.isFallback) return Response.redirect(originalUrl, 302);

  try {
    const imageResponse = await fetchWithTimeout(fetcher, scene.originalUrl, timeoutMs);
    if (!imageResponse.ok) {
      await imageResponse.body?.cancel();
      return Response.redirect(originalUrl, 302);
    }
    const upstreamType = (imageResponse.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
    const contentType = expectedContentType(scene.originalUrl);
    if (!contentType || upstreamType !== contentType) {
      await imageResponse.body?.cancel();
      return Response.redirect(originalUrl, 302);
    }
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
