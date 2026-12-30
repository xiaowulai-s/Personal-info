/* API helpers.
   5xx / 网络错误 → localStorage 预览模式回退（原有行为）。
   4xx（服务端明确拒绝，例如限流 429）→ 不回退、不假成功：提示用户并返回服务端真实数据。 */

const isClientError = (e) =>
  e && typeof e.status === "number" && e.status >= 400 && e.status < 500;

let noticeTimer;
function notice(msg) {
  // 事件供页面以后自行接管；没有监听器也有下面的 toast 兜底
  if (typeof window !== "undefined" && window.dispatchEvent && typeof CustomEvent !== "undefined") {
    window.dispatchEvent(new CustomEvent("api-rejected", { detail: msg }));
  }
  if (typeof document === "undefined" || !document.body) return;
  let el = document.querySelector("#apiNotice");
  if (!el) {
    el = document.createElement("div");
    el.id = "apiNotice";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.style.cssText = [
      "position:fixed", "left:50%", "bottom:28px", "transform:translateX(-50%)",
      "z-index:9999", "max-width:min(90vw,420px)", "padding:.8rem 1.4rem",
      "border-radius:999px", "background:var(--card,#fff)", "color:var(--ink,#5a4a55)",
      "font-family:var(--font-cute,'ZCOOL KuaiLe',sans-serif)", "font-size:.95rem",
      "box-shadow:0 8px 32px #f4679d33", "border:2px solid var(--pri,#ff8fb8)",
      "backdrop-filter:blur(14px)", "opacity:0", "transition:opacity .25s",
      "pointer-events:none", "text-align:center",
    ].join(";");
    document.body.appendChild(el);
  }
  el.textContent = msg; // textContent，不注入 HTML
  el.style.opacity = "1";
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { el.style.opacity = "0"; }, 3200);
}

async function req(path, opts) {
  const r = await fetch(path, opts);
  if (!r.ok) {
    const err = new Error("api " + r.status);
    err.status = r.status;
    if (isClientError(err)) {
      notice(r.status === 429
        ? "发送太频繁啦，歇一会儿再试 ✿"
        : "提交没成功，检查一下内容再试 ✿");
    }
    throw err;
  }
  return r.json();
}
const post = (path, data) =>
  req(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

const ls = {
  get: (k, d) => JSON.parse(localStorage.getItem(k) || JSON.stringify(d)),
  set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
};

/* ---- AI chat ---- */
export async function aiChat(messages) {
  try {
    const { reply } = await post("/api/chat", { mode: "chat", messages: messages.slice(-10) });
    return reply;
  } catch (e) {
    if (isClientError(e)) return "（刚刚发送太快啦，等一下再和西西酱说话 ✿）";
    return "AI 服务还没连上（预览模式）。部署到 Cloudflare 之后我就能真的陪你聊天啦 (｡•́︿•̀｡)";
  }
}

export async function aiTheme(desc) {
  return post("/api/chat", { mode: "theme", desc }); // caller handles fallback
}

/* ---- guestbook ---- */
export async function boardList() {
  try { return await req("/api/board"); } catch { return ls.get("board", []); }
}
export async function boardPost(item) {
  try { return await post("/api/board", item); }
  catch (e) {
    // 4xx 是明确拒绝：绝不能把内容写进 localStorage 假装成功
    if (isClientError(e)) return await boardList();
    const list = ls.get("board", []); list.unshift(item);
    ls.set("board", list.slice(0, 50)); return list;
  }
}

/* ---- forum ---- */
export async function forumThreads() {
  try { return await req("/api/forum"); } catch { return ls.get("forum", []); }
}
export async function forumNew(t) {
  try { return await post("/api/forum", { op: "thread", ...t }); }
  catch (e) {
    if (isClientError(e)) return await forumThreads();
    const list = ls.get("forum", []);
    list.unshift({ ...t, id: "l" + Date.now(), t: Date.now(), replies: [] });
    ls.set("forum", list); return list;
  }
}
export async function forumReply(id, r) {
  try { return await post("/api/forum", { op: "reply", id, ...r }); }
  catch (e) {
    if (isClientError(e)) return await forumThreads();
    const list = ls.get("forum", []);
    const th = list.find((x) => x.id === id);
    if (th) th.replies.push({ ...r, t: Date.now() });
    ls.set("forum", list); return list;
  }
}

/* ---- chat room ---- */
export async function roomFetch(since) {
  try { return await req("/api/room?since=" + (since || 0)); }
  catch { return ls.get("room", []).filter((m) => m.t > (since || 0)); }
}
export async function roomSend(msg) {
  try { return await post("/api/room", msg); }
  catch (e) {
    if (isClientError(e)) return await roomFetch(0);
    const list = ls.get("room", []);
    list.push({ ...msg, t: Date.now() });
    if (/@西西酱/.test(msg.text))
      list.push({ name: "西西酱", ai: true, text: "（预览模式下我先装个睡，部署后 @ 我就真的会回话哦）", t: Date.now() + 1 });
    ls.set("room", list.slice(-100)); return list;
  }
}

/* ---- ratings ---- */
export async function rateGet() {
  try { return await req("/api/rate"); } catch { return ls.get("rates", {}); }
}
export async function ratePost(id, stars) {
  try { return await post("/api/rate", { id, stars }); }
  catch (e) {
    if (isClientError(e)) return await rateGet();
    const all = ls.get("rates", {});
    const r = all[id] || { sum: 0, count: 0 };
    r.sum += stars; r.count++; all[id] = r;
    ls.set("rates", all); return all;
  }
}

export const esc = (s) =>
  String(s).replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]));
export const fmtTime = (t) => new Date(t).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
export const myName = {
  get: () => localStorage.getItem("nick") || "",
  set: (n) => localStorage.setItem("nick", n),
};
