const clip = (v, n) => String(v ?? '').slice(0, n);
// reads at most `max` bytes, so an oversized body is dropped instead of held in memory
const jsonBody = async (request, max = 8000) => {
  if (Number(request.headers.get('content-length')) > max) throw new Error('too large');
  const chunks = []; let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > max) throw new Error('too large');
    chunks.push(chunk);
  }
  const body = JSON.parse((await new Blob(chunks).text()) || '{}');
  if (!body || typeof body !== 'object') throw new Error('not an object');
  return body;
};
// only the game's own page may post: other sites are refused, and JSON makes browsers ask first
const fromGame = (request, url) => {
  const origin = request.headers.get('origin');
  return (!origin || origin === url.origin) && /^application\/json\b/i.test(request.headers.get('content-type') ?? '');
};
// one IPv6 household holds a whole /64, so it counts as one visitor
const visitor = request => {
  const ip = request.headers.get('cf-connecting-ip') ?? '';
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::');
  const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  return (tail === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b]).slice(0, 4).join(':');
};
// the address is only a counting key; it is never stored
const tooMany = async (limiter, request) => !!limiter && !(await limiter.limit({ key: visitor(request) })).success;
const noContent = () => new Response(null, { status: 204 });
const reply = (body, status = 200) => Response.json(body, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/event') {
      if (request.method !== 'POST' || !fromGame(request, url)) return noContent();
      try {
        if (await tooMany(env.EVENT_LIMIT, request)) return new Response(null, { status: 429 });
        const body = await jsonBody(request);
        const session_id = clip(body.session_id, 64).trim();
        const event = clip(body.event, 40).trim();
        if (session_id && event && env.DB) {
          const meta = typeof body.meta === 'string' ? body.meta : JSON.stringify(body.meta ?? {});
          await env.DB.prepare(
            'INSERT INTO events (session_id, event, device, ref, utm_source, utm_campaign, meta) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).bind(
            session_id,
            event,
            clip(body.device, 16) || null,
            clip(body.ref, 120) || null,
            clip(body.utm_source, 80) || null,
            clip(body.utm_campaign, 80) || null,
            clip(meta, 500) || null
          ).run();
        }
      } catch { }
      return noContent();
    }
    if (url.pathname === '/api/feedback') {
      if (request.method !== 'POST') return reply({ ok: false }, 405);
      if (!fromGame(request, url)) return reply({ ok: false }, 403);
      try {
        if (await tooMany(env.NOTE_LIMIT, request)) return reply({ ok: false }, 429);
        const body = await jsonBody(request);
        const message = clip(String(body.message ?? '').trim(), 2000);
        if (!message) return reply({ ok: false }, 400);
        if (env.DB) {
          const lightsRaw = Number(body.lights);
          const lights = Number.isFinite(lightsRaw) ? Math.max(0, Math.min(999, lightsRaw | 0)) : null;
          await env.DB.prepare(
            'INSERT INTO feedback (session_id, device, stage, lights, mood, message, contact) VALUES (?, ?, ?, ?, ?, ?, ?)'
          ).bind(
            clip(body.session_id, 64).trim() || null,
            clip(body.device, 16).trim() || null,
            clip(body.stage, 40).trim() || null,
            lights,
            clip(String(body.mood ?? '').trim(), 40) || null,
            message,
            clip(String(body.contact ?? '').trim(), 120) || null
          ).run();
        }
        return reply({ ok: true });
      } catch {
        return reply({ ok: false }, 400);
      }
    }
    if (url.pathname.startsWith('/api/')) return new Response(null, { status: 404 });
    return env.ASSETS.fetch(request);
  }
};
