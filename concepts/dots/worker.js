// mteam.space: the static site (dist/site) plus one live route.
// /live.json is today's numbers from yosef-hub (hub/live.py), reached through the Workers VPC service
// `dots-live` and cached at the edge for 10 minutes, so visitors never wait on the hub and the hub sees
// at most a few requests an hour. If the hub is down the page gets 503 and the live pictures sit out.
const TTL = 600;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname !== '/live.json') return env.ASSETS.fetch(req);
    const cache = caches.default, key = new Request(url.origin + '/live.json');
    let res = await cache.match(key);
    if (res) return res;
    try {
      const hub = await env.HUB.fetch('http://127.0.0.1:8831/live.json', { signal: AbortSignal.timeout(4000) });
      if (!hub.ok) throw new Error('hub ' + hub.status);
      const body = await hub.text();
      JSON.parse(body); // never pass along something that isn't JSON
      res = new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${TTL}` } });
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (e) {
      return new Response('{}', { status: 503, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
  },
};
