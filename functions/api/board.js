// Guestbook backed by Cloudflare KV. Bind a KV namespace named BOARD to the Pages project.
import { limit, tooMany, clean, duplicate } from "./_guard.js";
const KEY = "guestbook";
const MAX_PER_MIN = 5;

export async function onRequestGet({ env }) {
  if (!env.BOARD) return json([], 200);
  const list = JSON.parse((await env.BOARD.get(KEY)) || "[]");
  return json(list);
}

export async function onRequestPost({ request, env }) {
  const g = limit(request, "board", MAX_PER_MIN);
  if (!g.ok) return tooMany(g.retry);
  if (!env.BOARD) return json({ error: "KV not bound" }, 500);
  const raw = await request.json().catch(() => ({}));
  const name = clean(raw.name);
  const msg = clean(raw.msg);
  if (!name || !msg || name.length > 16 || msg.length > 120)
    return json({ error: "invalid" }, 400);
  const list = JSON.parse((await env.BOARD.get(KEY)) || "[]");
  // 幂等去重：返回原列表（200），不写第二条。返回 4xx 会让前端静默退回 localStorage。
  if (duplicate(request, "board", `${name}|${msg}`)) return json(list);
  list.unshift({ name, msg, t: Date.now() });
  await env.BOARD.put(KEY, JSON.stringify(list.slice(0, 200)));
  return json(list);
}

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
