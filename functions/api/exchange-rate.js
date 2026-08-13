const CURRENCIES = new Set(['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'HKD', 'SGD', 'AUD', 'CAD', 'CHF']);
const DEFAULT_TIMEOUT_MS = 8000;

function json(payload, status, cacheControl) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': cacheControl,
      'x-content-type-options': 'nosniff'
    }
  });
}

function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function normalizeRate(payload, base, quote) {
  if (!Array.isArray(payload)) return null;
  const record = payload.find(value => value?.base === base && value?.quote === quote);
  const rate = Number(record?.rate);
  if (!record || !isDateKey(record.date) || !Number.isFinite(rate) || rate <= 0) return null;
  return { date: record.date, base, quote, rate };
}

function deadlineAfter(timeoutMs, controller) {
  let timer;
  let expired = false;
  const promise = new Promise((_resolve, reject) => {
    timer = setTimeout(() => {
      expired = true;
      const error = new Error('exchange timeout');
      error.name = 'TimeoutError';
      controller.abort(error);
      reject(error);
    }, timeoutMs);
  });
  return { promise, expired: () => expired, clear: () => clearTimeout(timer) };
}

export async function onRequestGet(context) {
  const { request, data } = context;
  const params = new URL(request.url).searchParams;
  const base = params.get('base') || '';
  const quote = params.get('quote') || '';
  if (!CURRENCIES.has(base) || !CURRENCIES.has(quote) || base === quote) {
    return json({ error: 'invalid_currency_pair' }, 400, 'no-store');
  }

  const cacheUrl = new URL('/api/exchange-rate', request.url);
  cacheUrl.search = new URLSearchParams({ base, quote }).toString();
  const cacheKey = new Request(cacheUrl);
  const cache = data?.cache || globalThis.caches?.default;
  const cached = cache && await cache.match(cacheKey);
  if (cached) return cached;

  const upstream = new URL('https://api.frankfurter.dev/v2/rates');
  upstream.search = new URLSearchParams({ base, quotes: quote }).toString();
  const controller = new AbortController();
  const timeoutMs = Number.isFinite(data?.timeoutMs) && data.timeoutMs > 0 ? data.timeoutMs : DEFAULT_TIMEOUT_MS;
  const deadline = deadlineAfter(timeoutMs, controller);

  try {
    const fetcher = data?.fetch || fetch;
    const normalized = await Promise.race([
      (async () => {
        const response = await fetcher(upstream, {
          headers: { accept: 'application/json' },
          signal: controller.signal
        });
        if (!response?.ok) throw new Error('exchange upstream failed');
        return normalizeRate(await response.json(), base, quote);
      })(),
      deadline.promise
    ]);
    if (!normalized) return json({ error: 'invalid_exchange_payload' }, 502, 'no-store');

    const response = json(normalized, 200, 'public, max-age=3600');
    if (cache) {
      const stored = cache.put(cacheKey, response.clone());
      if (context.waitUntil) context.waitUntil(stored);
      else await stored;
    }
    return response;
  } catch (error) {
    const timedOut = deadline.expired() || error?.name === 'TimeoutError';
    return json({ error: timedOut ? 'upstream_timeout' : 'upstream_unavailable' }, timedOut ? 504 : 502, 'no-store');
  } finally {
    deadline.clear();
  }
}
