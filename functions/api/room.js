// Public chat room in KV, polled by clients. @西西酱 summons the AI into the room.
import { askAI } from "./_ai.js";
import { limit, tooMany, clean, duplicate } from "./_guard.js";
const KEY = "room";
const MAX_PER_MIN = 15;
const MAX_AI_PER_MIN = 3;

export async function onRequestGet({ request, env }) {
  if (!env.BOARD) return json([]);
  const since = +new URL(request.url).searchParams.get("since") || 0;
  const list = JSON.parse((await env.BOARD.get(KEY)) || "[]");
  return json(list.filter((m) => m.t > since));
}

export async function onRequestPost({ request, env }) {
  const g = limit(request, "room", MAX_PER_MIN);
  if (!g.ok) return tooMany(g.retry);
  if (!env.BOARD) return json({ error: "KV not bound" }, 500);
  const raw = await request.json().catch(() => ({}));
  const name = clean(raw.name);
  const text = clean(raw.text);
  if (!name || !text || name.length > 16 || text.length > 200)
    return json({ error: "invalid" }, 400);

  const list = JSON.parse((await env.BOARD.get(KEY)) || "[]");
  // 幂等去重：返回原列表（200），不写第二条。返回 4xx 会让前端静默退回 localStorage。
  if (duplicate(request, "room", `${name}|${text}`)) return json(list.slice(-30));

  list.push({ name, text, t: Date.now() });
  // 先落盘再等上游：把 get→put 窗口从「一次 AI 调用」压到毫秒级。
  // KV 无原子写，只能缩短窗口、不能根治并发覆盖（根治需 Durable Objects / D1）。
  await env.BOARD.put(KEY, JSON.stringify(list.slice(-100)));

  // AI 召唤单独限流：命中时不丢用户消息，只跳过 AI 回复，避免烧上游额度
  if (/@西西酱/.test(text) && limit(request, "room:ai", MAX_AI_PER_MIN).ok) {
    const recent = list.slice(-8).map((m) => `${m.name}: ${m.text}`).join("\n");
    const reply = await askAI(env, [
      { role: "user", content: `你在西西个人网站的公共聊天室里。最近的聊天记录：\n${recent}\n\n${name} @了你。请自然地接话，简短（50字内），像群里的元气网友。` },
    ]);
    if (reply) {
      // AI 回复单独重读再写，避免覆盖这段时间内其他人发的消息
      const fresh = JSON.parse((await env.BOARD.get(KEY)) || "[]");
      fresh.push({ name: "西西酱", ai: true, text: clean(reply), t: Date.now() + 1 });
      await env.BOARD.put(KEY, JSON.stringify(fresh.slice(-100)));
      return json(fresh.slice(-30));
    }
  }
  return json(list.slice(-30));
}

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
