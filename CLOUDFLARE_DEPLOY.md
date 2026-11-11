# 郭权锐.com → Cloudflare Pages 部署手册

站点：`https://郭权锐.com`　punycode：**`xn--wqv704g2uc.com`**
Cloudflare 项目名：**`chanray`**　默认域：`chanray.pages.dev`
仓库：`Chanray-May9/Chanray`（分支 `main`）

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

## 部署步骤

### 1. 推代码

```powershell
git add -A
git commit -m "deploy: Cloudflare Pages 根域部署（base 改 /，加 _routes.json 与 pages 配置）"
git push origin main
```

### 2. Dynadot：NS 换成 Cloudflare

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
| 仓库 | `Chanray-May9/Chanray` |
| 生产分支 | `main` |
| Framework preset | `None`（或 `Vite`，两者都可以，关键是下面两项） |
| Build command | `npm ci --no-audit --no-fund \|\| npm install --no-audit --no-fund; npm run build` |
| Build output directory | `dist/client` |
| Root directory | 留空 |
| 环境变量 | `NODE_VERSION = 22` |
| Build system version | v2（默认） |

> 仓库里有 `bun.lock`，想用 Bun 就把 Build command 改成 `bun install && bun run build`，并在环境变量里设 `BUN_VERSION = 1.4.2`。两种实测都能出 `dist/client`。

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
