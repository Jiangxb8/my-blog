'use strict';

const { json, visitor, number, current } = require('./_stats-store');

async function onRequestGet({ env, request }) {
  const kv = env?.SITE_STATS;
  if (!kv) return json({ views: null, likes: null, liked: false, mode: 'unavailable' }, null, 503);
  const identity = visitor(request);
  if (identity.fresh && !await kv.get(`visited:${identity.id}`)) {
    const views = await number(kv, 'views') + 1;
    await Promise.all([kv.put('views', views), kv.put(`visited:${identity.id}`, '1')]);
  }
  return json(await current(kv, identity.id), identity.fresh ? identity.id : null);
}

module.exports = { onRequestGet };

