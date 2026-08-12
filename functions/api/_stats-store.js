'use strict';

const COOKIE_NAME = 'uriosh_visitor';

function json(payload, visitorId, status = 200) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (visitorId) {
    headers['set-cookie'] = `${COOKIE_NAME}=${visitorId}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`;
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function cookieValue(request, name) {
  const cookies = request.headers.get('cookie') || '';
  const item = cookies.split(';').map(value => value.trim()).find(value => value.startsWith(`${name}=`));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : '';
}

function visitor(request) {
  const existing = cookieValue(request, COOKIE_NAME);
  if (/^[a-f0-9-]{16,64}$/i.test(existing)) return { id: existing, fresh: false };
  return { id: crypto.randomUUID(), fresh: true };
}

async function number(kv, key) {
  const value = Number.parseInt(await kv.get(key) || '0', 10);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

async function current(kv, visitorId) {
  const [views, likes, liked] = await Promise.all([
    number(kv, 'views'),
    number(kv, 'likes'),
    kv.get(`liked:${visitorId}`)
  ]);
  return { views, likes, liked: liked === '1', mode: 'cloud' };
}

module.exports = { json, visitor, number, current };

