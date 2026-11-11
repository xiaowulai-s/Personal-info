// Forum threads + replies in KV (namespace BOARD). Mention @锐锐酱 in a reply to summon the AI.
import { askAI } from "./_ai.js";
import { limit, tooMany } from "./_guard.js";
const KEY = "forum";
const MAX_PER_MIN = 8;
const MAX_AI_PER_MIN = 3;

const load = async (env) => JSON.parse((await env.BOARD.get(KEY)) || "[]");
const save = (env, list) => env.BOARD.put(KEY, JSON.stringify(list.slice(0, 100)));

export async function onRequestGet({ env }) {
  if (!env.BOARD) return json([]);
  return json(await load(env));
}

export async function onRequestPost({ request, env }) {
  const g = limit(request, "forum", MAX_PER_MIN);
  if (!g.ok) return tooMany(g.retry);
  if (!env.BOARD) return json({ error: "KV not bound" }, 500);
  const b = await request.json().catch(() => ({}));
  const list = await load(env);

  if (b.op === "thread") {
    if (!ok(b.name, 16) || !ok(b.title, 40) || !ok(b.body, 500)) return json({ error: "invalid" }, 400);
    list.unshift({ id: crypto.randomUUID().slice(0, 8), name: b.name, title: b.title, body: b.body, t: Date.now(), replies: [] });
  } else if (b.op === "reply") {
    const th = list.find((x) => x.id === b.id);
    if (!th || !ok(b.name, 16) || !ok(b.text, 200)) return json({ error: "invalid" }, 400);
    th.replies.push({ name: b.name, text: b.text, t: Date.now() });
    if (th.replies.length > 50) th.replies.shift();
    // AI 召唤单独限流：命中时回复照常写入，只跳过 AI 回复
    if (/@锐锐酱/.test(b.text) && limit(request, "forum:ai", MAX_AI_PER_MIN).ok) {
      const reply = await askAI(env, [
        { role: "user", content: `你在锐锐个人网站的论坛里被 @ 了。帖子标题「${th.title}」，正文「${th.body}」。${b.name} 对你说：「${b.text.replace("@锐锐酱", "")}」。请像论坛网友一样简短回复（60字内）。` },
      ]);
      if (reply) th.replies.push({ name: "锐锐酱", ai: true, text: reply, t: Date.now() });
    }
  } else return json({ error: "bad op" }, 400);

  await save(env, list);
  return json(list);
}

const ok = (s, n) => typeof s === "string" && s.trim() && s.length <= n;
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
