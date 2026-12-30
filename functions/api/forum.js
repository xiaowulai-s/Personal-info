// Forum threads + replies in KV (namespace BOARD). Mention @西西酱 in a reply to summon the AI.
import { askAI } from "./_ai.js";
import { limit, tooMany, clean, duplicate } from "./_guard.js";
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
  let threadId = null;
  let aiPrompt = "";

  if (b.op === "thread") {
    const name = clean(b.name), title = clean(b.title), body = clean(b.body);
    if (!ok(name, 16) || !ok(title, 40) || !ok(body, 500)) return json({ error: "invalid" }, 400);
    if (duplicate(request, "forum:thread", `${name}|${title}|${body}`)) return json(list);
    const th = { id: crypto.randomUUID().slice(0, 8), name, title, body, t: Date.now(), replies: [] };
    threadId = th.id;
    list.unshift(th);
  } else if (b.op === "reply") {
    const id = clean(b.id);
    const th = list.find((x) => x.id === id);
    const name = clean(b.name), text = clean(b.text);
    if (!th || !ok(name, 16) || !ok(text, 200)) return json({ error: "invalid" }, 400);
    if (duplicate(request, "forum:reply", `${id}|${name}|${text}`)) return json(list);
    th.replies.push({ name, text, t: Date.now() });
    if (th.replies.length > 50) th.replies.shift();
    threadId = th.id;
    // AI 召唤单独限流：命中时回复照常写入，只跳过 AI 回复
    if (/@西西酱/.test(text) && limit(request, "forum:ai", MAX_AI_PER_MIN).ok) {
      aiPrompt = `你在西西个人网站的论坛里被 @ 了。帖子标题「${th.title}」，正文「${th.body}」。${name} 对你说：「${text.replace("@西西酱", "")}」。请像论坛网友一样简短回复（60字内）。`;
    }
  } else return json({ error: "bad op" }, 400);

  // 先落盘用户内容，缩短 get→put 窗口；KV 无原子写，只能缓解并发覆盖
  await save(env, list);

  if (aiPrompt) {
    const reply = await askAI(env, [{ role: "user", content: aiPrompt }]);
    if (reply) {
      const fresh = await load(env);
      const th = fresh.find((x) => x.id === threadId);
      if (th) {
        th.replies.push({ name: "西西酱", ai: true, text: clean(reply), t: Date.now() });
        await save(env, fresh);
        return json(fresh);
      }
    }
  }
  return json(list);
}

const ok = (s, n) => typeof s === "string" && s.trim() && s.length <= n;
const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
