'use strict';

const { json, visitor, number, current } = require('../_stats-store');

async function onRequestPost({ env, request }) {
  const kv = env?.SITE_STATS;
  if (!kv) return json({ views: null, likes: null, liked: false, mode: 'unavailable' }, null, 503);
  const identity = visitor(request);
  const key = `liked:${identity.id}`;
  const liked = await kv.get(key) === '1';
  const likes = Math.max(0, await number(kv, 'likes') + (liked ? -1 : 1));
  await Promise.all([kv.put('likes', likes), kv.put(key, liked ? '0' : '1')]);
  return json(await current(kv, identity.id), identity.fresh ? identity.id : null);
}

module.exports = { onRequestPost };

