const clip = (v, n) => String(v ?? '').slice(0, n);
const jsonBody = async (request, max = 8000) => {
  const text = await request.text();
  if (text.length > max) throw new Error('too large');
  return JSON.parse(text || '{}');
};
const noContent = () => new Response(null, { status: 204 });
const reply = (body, status = 200) => Response.json(body, { status });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/event') {
      if (request.method !== 'POST') return noContent();
      try {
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
      try {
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
