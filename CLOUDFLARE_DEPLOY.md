# 郭权锐.com → Cloudflare Pages 运维手册

> **状态：站点已上线**（2026-11-11 只读复测），但**仓库里的新改动尚未部署** —— 线上跑的仍是旧版接口。下面的「部署步骤」是当时的实施记录，保留作回滚/重建参考，不需要重做。

> **2026-12-30 更新**：主部署目标已改为 **GitHub Pages 项目页** `https://xiaowulai-s.github.io/Personal-info/`，`vite.config.ts` 的 `base` 为 `/Personal-info/`，由 `.github/workflows/deploy-pages.yml` 在 push 到 `main` 时自动部署（仓库须为 public，Settings → Pages → Source 选 GitHub Actions）。GitHub Pages 只提供静态资源、没有 Pages Functions，`/api/*` 会退回 localStorage 预览模式。以下 Cloudflare Pages 内容保留作旧站/回滚参考，其域名 `xn--wqv704g2uc.com` 目前仍服务旧版。

站点：`https://郭权锐.com`　punycode：**`xn--wqv704g2uc.com`**
Cloudflare 项目名：**`chanray`**　默认域：`chanray.pages.dev`（已 307 跳到中文域）
**代码仓库（本地 `origin`）：`xiaowulai-s/Personal-info`** — `https://github.com/xiaowulai-s/Personal-info.git`，分支 `main`

> 旧文档里的 `Chanray-May9/Chanray` 是当时 Cloudflare Pages 建项目时填的仓库，**不是**现在的代码仓库，别往那边推。Pages 控制台实际连的 Git 仓库需自行核对：若仍连旧仓库，push 到新仓库不会触发 Git 集成部署，只能靠 `deploy-cloudflare.yml`（需配 `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`）。

---

## 当前状态（2026-11-11 只读实测）

| 项 | 结果 |
|---|---|
| NS 委派 | ✅ `hera/elias.ns.cloudflare.com` |
| 自定义域 / www / HTTP→HTTPS | ✅ 200 / 200 / 301 |
| 静态路由 7 条 | ✅ 全 200 |
| `/api/board`、`rate`、`room`、`forum` GET | ✅ 全 200 |
| `BOARD` KV | ✅ 已绑定，已有真实留言数据 |
| `ZHIPU_API_KEY` | ⚠️ 未验证（未发 POST，避免消耗线上额度） |
| 代码仓库 | `main` 已推送至 `xiaowulai-s/Personal-info`（**private**），本地与远端一致；改动尚未部署到线上 |
| 仓库可见性 | private（2026-11-11 13:40 核实），匿名 API / 网页 / raw 全 404；查 Actions 需带凭据 |

---

## 写接口防护（2026-11-11 新增，待部署）

共用模块 `functions/api/_guard.js`：按 `CF-Connecting-IP` + 接口名的**内存滑动窗口**（60 秒），超限返回 `429` + `Retry-After`。零 KV 写，避免吃掉每天 1000 次写额度、把限流器本身变成 DoS 入口。

| 接口 | 阈值/分钟 | 调参位置 |
|---|---|---|
| `board` 留言 | 5 | `board.js` `MAX_PER_MIN` |
| `rate` 评分 | 20 | `rate.js` `MAX_PER_MIN` |
| `room` 聊天 | 15 | `room.js` `MAX_PER_MIN` |
| `forum` 发帖/回复 | 8 | `forum.js` `MAX_PER_MIN` |
| `chat` AI 对话/换装 | 8 | `chat.js` `MAX_PER_MIN` |
| `@锐锐酱`（room/forum） | 3 | `MAX_AI_PER_MIN` |

- AI 闸命中时**不丢用户消息**，只跳过 AI 回复 —— 防止有人刷 `@锐锐酱` 烧智谱额度。
- `chat` 另加 prompt 截断：最多 10 条历史、每条 1000 字、总计 4000 字。
- 局限：计数在每个 isolate 内存里，多实例下是近似值；要硬限流得上 Cloudflare Rate Limiting / Durable Objects。
- 下划线前缀的共用模块不会被 Pages 暴露成路由：`GET /api/_ai` 实测 404，`_guard.js` 同理。

**输入清洗 / 幂等去重**：`_guard.js` 的 `clean()` 剥离控制字符、零宽字符与 bidi 覆盖符，折叠空格但保留换行；所有写接口的文本字段先清洗再校验长度。`duplicate()` 对同一 IP 60 秒内的相同内容**返回原列表（HTTP 200）、不写第二条** —— 用幂等而不是 4xx，用户无感。`public/cute/js/api.js` 已修复 4xx 处理：服务端明确拒绝时**不写 localStorage**、弹提示并返回服务端真实数据；只有 5xx / 网络错误才回退预览模式。前端渲染已有 `esc()`，KV 里的 `<h1>很棒</h1>` 是注入尝试但已被转义。**未做**敏感词库 / 人工审核队列：需要词表与审核口径，容易误伤。

**KV 并发写（只缓解，未根治）**：`room`/`forum` 原先在 `await askAI()`（可能数秒）之后才 `put`，期间别人的消息会被整表覆盖。现改为**先落盘用户内容 → 再调 AI → AI 回复单独重读再写**，把 `get→put` 窗口从数秒压到毫秒级。KV 最终一致、无原子写/CAS，多 isolate 并发仍可能丢数据；根治要换 Durable Objects 或 D1（需新增 Cloudflare 绑定，属生产配置变更，未做）。

---

## 架构

```
浏览器
  │  https://郭权锐.com
  ▼
Cloudflare（DNS + CDN + 证书）
  │
  ├── 静态  /  /works  /gallery  /log  /contact  /model  /cute/*
  │     └── Cloudflare Pages ── dist/client（TanStack Start 预渲染产物）
  │
  └── /api/*  ── Cloudflare Pages Functions ── functions/api/*.js
        ├── /api/board   留言板        KV: BOARD
        ├── /api/rate    照片评分      KV: BOARD
        ├── /api/room    聊天室        KV: BOARD
        ├── /api/forum   论坛          KV: BOARD
        └── /api/chat    AI 对话/换装  Secret: ZHIPU_API_KEY
```

前端和后端**同一个部署单元、同一个域名**，所以没有任何 CORS，也没有第二个服务要维护。

---

## 已经改好的 4 个文件

| 文件 | 改了什么 |
|---|---|
| `vite.config.ts` | `base: "/Chanray/"` → `base: "/"`。**这一条不改，绑上域名就是白屏** —— 原来的子路径前缀会让所有 `/assets/*` 指到 `/Chanray/assets/*` |
| `wrangler.jsonc` | `name` 改成 `chanray`，去掉 Worker 的 `main`，加 `pages_build_output_dir: "dist/client"`，加 `BOARD` KV 绑定占位 |
| `public/_routes.json` | 新增。只让 `/api/*` 走 Functions，其它请求直接由 CDN 出静态文件，不消耗 Functions 额度 |
| `.github/workflows/deploy-pages.yml` | 停用 `push` 自动触发，防止根路径版本的产物被发到 `github.io/Chanray/` 变成白屏 |

`public/_routes.json` 放 `public/` 里，Vite 会自动复制到 `dist/client/_routes.json` —— 已实测确认。

---

## 部署步骤（历史记录，2–9 已完成，仅作回滚参考）

### 1. 推代码 —— **已完成**

本地基线提交后按约定攒批推送，首次推送创建了远端 `main`；之后有 upstream，直接 `git push` 即可：

```powershell
git push -u origin main   # 仅首次
git push                  # 之后
```

> 仓库当前为 **private**（2026-11-11 13:40 核实），push 不会公开源码；仍需账号有写权限。若日后改回 public，`wrangler.jsonc` 的 KV id 与 `deploy-cloudflare.yml` 的 account id 会一并公开（无密钥）。私有仓库的匿名 API / 网页 / raw 访问返回 404，查 Actions 必须带凭据。

### 2. Dynadot：NS 换成 Cloudflare（已完成）

1. Dynadot → **My Domains → Manage Domains**
2. `郭权锐.com` 行 → **Action → Name Servers**
3. 删掉 `ns1.dyna-ns.net` / `ns2.dyna-ns.net`
4. 填 Cloudflare 给的两个 NS（在下一步建完站点后显示）
5. 保存

> 现在的 NS 是 `ns1/ns2.dyna-ns.net`（Dynadot 默认），A 记录指向 `185.53.179.149`（停放页）。改 NS 后这两条旧记录自动失效，不用手动删。

### 3. Cloudflare：添加站点

1. Dashboard → **Add a site** → 输入 `xn--wqv704g2uc.com` → **Free**
2. 等扫描完成后，**删掉**扫描出的旧 A 记录（`185.53.179.149`）
3. 记下页面给出的两个 NS，回第 2 步填进 Dynadot
4. 回到 Cloudflare 点 **Check nameservers now**，等状态变 **Active**

### 4. Cloudflare Pages：建项目 `chanray`

**Workers & Pages → Create → Pages → Connect to Git**

| 配置项 | 值 |
|---|---|
| 仓库 | `Chanray-May9/Chanray`（当时填的；新代码仓库是 `xiaowulai-s/Personal-info`，以控制台实际绑定为准） |
| 生产分支 | `main` |
| Framework preset | `None`（或 `Vite`，两者都可以，关键是下面两项） |
| Build command | `bun install --frozen-lockfile && bun run build` |
| Build output directory | `dist/client` |
| Root directory | 留空 |
| 环境变量 | `NODE_VERSION = 22`、`BUN_VERSION = 1.4.4` |
| Build system version | v2（默认） |

> 仓库里**只有 `bun.lock`、没有 `package-lock.json`**，统一走 Bun。GitHub Actions 的 `deploy-cloudflare.yml` 已于 2026-11-11 改成同一套命令 —— 之前 CI 用 npm，解析出的依赖树与本地不一致，`Build` 步骤失败。本地 `bun install --frozen-lockfile` + `bun run build` 已实测通过。

点 **Save and Deploy**。构建日志最后应该出现：

```
[prerender] Prerendered 7 pages:
[prerender] - /
[prerender] - /model
[prerender] - /gallery
[prerender] - /works
[prerender] - /contact
[prerender] - /log
[prerender] - /cute/index.html
```

部署完先访问 `https://chanray.pages.dev` 确认站点正常。

### 5. 绑 KV（留言板/论坛/聊天室/评分没它就用不了）

```powershell
npx wrangler kv namespace create BOARD
# 输出里会给出 id，形如 a1b2c3d4e5f6...
```

Pages 项目 → **Settings → Bindings → Add → KV namespace**：

| 项 | 值 |
|---|---|
| Variable name | `BOARD` |
| KV namespace | 选刚建的那个 |

> 五个接口共用同一个 `BOARD`。不绑的话 `board/rate/room/forum` 会返回 `KV not bound`，前端会自动退回 localStorage 预览模式。

### 6. 绑 AI 密钥

Pages 项目 → **Settings → Variables and Secrets → Add**：

| Variable name | Value | 类型 |
|---|---|---|
| `ZHIPU_API_KEY` | 你的智谱 API Key | **Secret（加密）** |

`functions/api/_ai.js` 调用的是 `https://open.bigmodel.cn/api/paas/v4/chat/completions`，模型 `glm-4.7-flash`。没有这个 key 时 `/api/chat` 返回 `{"error":"ZHIPU_API_KEY not configured"}`，聊天室和论坛里 @锐锐酱 不会回话，其余功能正常。

### 7. 绑中文域名

Pages 项目 → **Custom domains → Set up a custom domain**，依次添加：

```
xn--wqv704g2uc.com
www.xn--wqv704g2uc.com
```

**必须填 punycode**，填 `郭权锐.com` 会报 invalid domain。

Cloudflare 会自动建 CNAME flattening 记录，状态从 `Initializing` → `Active`，通常 1–15 分钟。

### 8. SSL 设置

域名 → **SSL/TLS → Overview**：加密模式选 **Full (strict)**（不要 Flexible，会无限重定向）。

**SSL/TLS → Edge Certificates**：

```
Always Use HTTPS:         ON
Automatic HTTPS Rewrites: ON
Minimum TLS Version:      1.2
TLS 1.3:                  ON
```

Pages 自定义域的证书由 Cloudflare 自动签发和续期，不需要 certbot，不需要 Let's Encrypt 申请。

### 9. GitHub Pages 收尾

仓库 **Settings → Pages → Custom domain** 清空（保留默认 `chanray-may9.github.io` 即可）。
如果不想要旧的 `chanray-may9.github.io/Chanray/` 继续被人访问，在仓库根放一个跳转页，或者直接在 Settings → Pages 里把 Source 设为 `None`。

---

## 验证

```powershell
# 1. NS
Resolve-DnsName xn--wqv704g2uc.com -Type NS -Server 8.8.8.8

# 2. 解析（Cloudflare 边缘 IP）
Resolve-DnsName xn--wqv704g2uc.com -Type A -Server 8.8.8.8

# 3. 首页
curl.exe -sI https://xn--wqv704g2uc.com

# 4. 静态路由
curl.exe -sL -o NUL -w "/works -> %{http_code}`n"      https://xn--wqv704g2uc.com/works
curl.exe -sL -o NUL -w "/gallery -> %{http_code}`n"    https://xn--wqv704g2uc.com/gallery
curl.exe -sL -o NUL -w "/model -> %{http_code}`n"      https://xn--wqv704g2uc.com/model
curl.exe -sL -o NUL -w "/cute/index.html -> %{http_code}`n" https://xn--wqv704g2uc.com/cute/index.html

# 5. 后端
curl.exe -s https://xn--wqv704g2uc.com/api/board
curl.exe -s https://xn--wqv704g2uc.com/api/rate
curl.exe -s https://xn--wqv704g2uc.com/api/room
curl.exe -s https://xn--wqv704g2uc.com/api/forum

# 6. 写接口（PowerShell 里中文要落文件再传，否则引号会被吃掉）
$tmp = New-TemporaryFile
'{"name":"Chanray","msg":"第一条留言"}' | Set-Content $tmp -Encoding utf8 -NoNewline
curl.exe -s -H "content-type: application/json" --data-binary "@$($tmp.FullName)" https://xn--wqv704g2uc.com/api/board
Remove-Item $tmp

# 7. 证书
curl.exe -Iv https://xn--wqv704g2uc.com 2>&1 | Select-String "issuer|subject|HTTP/"
```

期望：静态页全 200（`/works` 会先 308 到 `/works/` 再 200，正常）；`/api/board` 返回 JSON 数组而不是 HTML；证书 issuer 是 `Google Trust Services` 或 `Let's Encrypt`（Cloudflare 签发）。

浏览器直接输 `郭权锐.com`，地址栏会显示成 `xn--wqv704g2uc.com` —— 这是 Chrome/Edge 对中文域名的防钓鱼显示策略，属正常现象。

---

## 本地已验证的结论

`bun install` → `bun run build` → `wrangler pages dev dist/client` 全流程跑通：

| 项目 | 结果 |
|---|---|
| 构建产物 | `dist/client`，7 个预渲染页面 + `assets/` + `cute/` + `character.glb` |
| `_routes.json` 进产物 | ✅ `dist/client/_routes.json` |
| 资源路径 | ✅ `/assets/styles-*.css` 等已是根路径，不再是 `/Chanray/assets/` |
| `/` `/works/` `/gallery/` `/log/` `/contact/` `/model/` `/cute/index.html` | ✅ 200 |
| `GET/POST /api/board` | ✅ 读写 KV 正常 |
| `POST /api/rate` | ✅ `{"photo-1":{"sum":5,"count":1}}` |
| `POST /api/room` | ✅ |
| `POST /api/forum` | ✅ 建帖返回 id |
| `POST /api/chat` 无 key | ✅ `{"error":"ZHIPU_API_KEY not configured"}` HTTP 500 |
| wrangler 识别的项目名 | ✅ `chanray.pages.dev`（来自 `wrangler.jsonc`） |
| 2026-11-11 补测：`bun run build` | ✅ 7 页预渲染，`_routes.json` 在 `dist/client` |
| 2026-11-11 补测：`node --check functions/api/*.js` | ✅ 7 个文件语法全通过（Node 22.22.2） |
| 2026-11-11 补测：限流单测 | ✅ 8/8 通过（阈值、429 + `Retry-After`、IP/scope 隔离、窗口过期恢复、可信 IP 优先） |
| 2026-11-11 补测：`GET /api/_ai` | ✅ 404（下划线共用模块不暴露为路由） |
| 2026-11-11 补测：输入清洗 + 接口集成测试 | ✅ 15/15 通过（clean / duplicate / 限流回归 / mock KV 下 board、room、forum 写入与幂等） |
| 2026-11-11 补测：头像本地化 | ✅ 产物无 `raw.githubusercontent.com`；`/cute/photo/avatar.jpg` 在 `dist/client` 且字节一致 |
| 2026-11-11 补测：cute 静态页 | ✅ 9 页预渲染（比原来多 2 页，crawler 跟进新链接），但 3 个 HTML 的 md5 与 `public/cute/` 完全一致，未被覆盖 |
| 2026-11-11 补测：4xx 回退修复 | ✅ 12/12 通过（429/400 不写 localStorage、返回服务端真实列表、派发提示；5xx 与网络错误仍回退；200 正常；esc 回归） |

预览图：`preview-home.png`、`preview-works.png`、`preview-cute.png`。

---

## 坑位速查

| 现象 | 原因 |
|---|---|
| 绑上域名后白屏、控制台 `GET /Chanray/assets/... 404` | `vite.config.ts` 的 `base` 还是 `/Chanray/` |
| 页面能开但没有样式 | 同上，`base` 没改 |
| `/api/board` 返回 HTML 而不是 JSON | `dist/client/_routes.json` 缺失。确认 `public/_routes.json` 存在且构建后出现在产物根目录 |
| `/api/board` 返回 `{"error":"KV not bound"}` | KV 绑定名必须是 `BOARD`，大写 |
| 聊天室 @锐锐酱 不回话 | 没配 `ZHIPU_API_KEY`，或者 key 无效/额度用完 |
| 绑定后报 `Invalid domain` | 填了中文，必须填 `xn--wqv704g2uc.com` |
| `ERR_TOO_MANY_REDIRECTS` | SSL 模式是 Flexible，改成 Full (strict) |
| 自定义域一直 `Initializing` | 域名 NS 还没 Active，或 Cloudflare 里还残留旧 A 记录 `185.53.179.149` |
| 改了代码但线上没更新 | 确认 Cloudflare Pages 项目的生产分支是 `main`，且没被 GitHub Pages workflow 的产物覆盖（两者独立，不会互相覆盖） |
| 构建在 Cloudflare 上失败但本地成功 | 检查环境变量 `NODE_VERSION=22`；仓库有 `bun.lock`，若用 npm 会忽略它，必要时改 `bun install && bun run build` |
| 想用子域（如 `blog.xn--wqv704g2uc.com`） | 免费 Universal SSL 只覆盖一级子域，二级要 Advanced Certificate |
| 写接口返回 429 `rate limited` | 触发新增的应用层限流，见「写接口防护」调对应 `MAX_PER_MIN` |
| 被限流后留言「看起来发出去了」 | 已修复：4xx 不再写 localStorage，会弹提示并返回服务端真实列表 |
| 论坛/聊天室 @锐锐酱 偶尔不回话 | AI 限流（3 次/分钟）命中，消息已正常发出、只跳过 AI；不是 key 失效 |
| push 到 `xiaowulai-s/Personal-info` 后线上没更新 | Pages 项目可能仍连旧仓库；检查 `deploy-cloudflare.yml` 的两个 Secret 是否配置 |
| Actions 的 Build 步骤失败 | 曾因仓库只有 `bun.lock` 却走 `npm install`；workflow 已统一改为 bun |
| Actions 显示部署步骤 skipped | 没配 `CLOUDFLARE_API_TOKEN`，只构建不部署 —— 这是预期行为，线上不会变 |
| 同一条留言刷新后还是只有一条 | 幂等去重生效（同 IP 60 秒内相同内容），预期行为 |
| 主站头像裂图 | 已改用 `/cute/photo/avatar.jpg`；删 `public/cute/photo/` 会一起坏 |
| 多人同时发言偶发丢消息 | KV 无原子写，现有方案只缩短窗口；根治需 Durable Objects / D1 |
| 私有仓库的匿名 API / 网页 / raw 全 404 | 仓库已设 private，不是仓库丢失；查 Actions / API 需带凭据 |

---

## 免费额度

| 项目 | 免费额度 |
|---|---|
| Pages 静态请求 | 无限 |
| Pages Functions | 100,000 次/天，CPU 10ms/次 |
| Pages 构建 | 500 次/月 |
| KV 读 | 100,000 次/天 |
| KV 写 | 1,000 次/天（留言板/聊天室够用，流量大了要升） |
| 单文件上限 | 25 MiB（`character.glb` 1.4 MB 没问题） |
