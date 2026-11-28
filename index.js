const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Secret',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS },
  });
}

function isAuthorized(req, env) {
  const secret = req.headers.get('X-Admin-Secret') || '';
  return Boolean(env.ADMIN_SECRET && secret === env.ADMIN_SECRET);
}

async function publishDueNewsletters(env) {
  const now = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE newsletters SET status = 'published', updated_at = ? WHERE status = 'scheduled' AND publish_at IS NOT NULL AND publish_at <= ?"
  ).bind(now, now).run();
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(publishDueNewsletters(env));
  },

  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    const path = url.pathname;

    // Public: list published newsletters (also auto-publishes due scheduled items)
    if (request.method === 'GET' && path === '/api/newsletters') {
      await publishDueNewsletters(env);
      const { results } = await env.DB.prepare(
        "SELECT id, title, issue_label, template, publish_at, payload_json, updated_at FROM newsletters WHERE status = 'published' ORDER BY COALESCE(publish_at, updated_at) DESC"
      ).all();
      return json(results);
    }

    // Admin routes
    if (path.startsWith('/api/admin/newsletters')) {
      if (!isAuthorized(request, env)) return json({ error: 'Unauthorized' }, 401);

      if (request.method === 'GET' && path === '/api/admin/newsletters') {
        await publishDueNewsletters(env);
        const { results } = await env.DB.prepare(
          'SELECT id, title, issue_label, template, status, publish_at, payload_json, created_at, updated_at FROM newsletters ORDER BY updated_at DESC'
        ).all();
        return json(results);
      }

      if (request.method === 'POST' && path === '/api/admin/newsletters') {
        const body = await request.json();
        const now = new Date().toISOString();
        const res = await env.DB.prepare(
          'INSERT INTO newsletters (title, issue_label, template, status, publish_at, payload_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(
          body.title || 'بدون عنوان',
          body.issue_label || '',
          body.template || 't1',
          body.status || 'draft',
          body.publish_at || null,
          JSON.stringify(body.payload || {}),
          now,
          now
        ).run();
        return json({ ok: true, id: res.meta.last_row_id }, 201);
      }

      const match = path.match(/^\/api\/admin\/newsletters\/(\d+)$/);
      if (match) {
        const id = Number(match[1]);
        if (request.method === 'PUT') {
          const body = await request.json();
          const now = new Date().toISOString();
          await env.DB.prepare(
            'UPDATE newsletters SET title = ?, issue_label = ?, template = ?, status = ?, publish_at = ?, payload_json = ?, updated_at = ? WHERE id = ?'
          ).bind(
            body.title || 'بدون عنوان',
            body.issue_label || '',
            body.template || 't1',
            body.status || 'draft',
            body.publish_at || null,
            JSON.stringify(body.payload || {}),
            now,
            id
          ).run();
          return json({ ok: true, id });
        }
        if (request.method === 'DELETE') {
          await env.DB.prepare('DELETE FROM newsletters WHERE id = ?').bind(id).run();
          return json({ ok: true });
        }
      }
    }

    return json({ error: 'Not Found' }, 404);
  },
};
