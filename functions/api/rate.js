// Photo star ratings in KV: { photoId: { sum, count } }.
import { limit, tooMany, clean } from "./_guard.js";
const KEY = "rates";
const MAX_PER_MIN = 20;

export async function onRequestGet({ env }) {
  if (!env.BOARD) return json({});
  return json(JSON.parse((await env.BOARD.get(KEY)) || "{}"));
}

export async function onRequestPost({ request, env }) {
  const g = limit(request, "rate", MAX_PER_MIN);
  if (!g.ok) return tooMany(g.retry);
  if (!env.BOARD) return json({ error: "KV not bound" }, 500);
  const raw = await request.json().catch(() => ({}));
  const id = clean(raw.id);
  const n = +raw.stars;
  if (!id || id.length > 64 || !(n >= 1 && n <= 5)) return json({ error: "invalid" }, 400);
  const all = JSON.parse((await env.BOARD.get(KEY)) || "{}");
  const r = all[id] || { sum: 0, count: 0 };
  r.sum += Math.round(n); r.count++;
  all[id] = r;
  await env.BOARD.put(KEY, JSON.stringify(all));
  return json(all);
}

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
