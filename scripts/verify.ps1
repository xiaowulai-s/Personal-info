<#
.SYNOPSIS
    GitHub Pages 项目页上线验证 —— 静态路由 / 资源路径 / 身份自检
    目标：https://xiaowulai-s.github.io/Personal-info/
    GitHub Pages 没有 Pages Functions，默认跳过 /api/* 检查。

.EXAMPLE
    pwsh -File scripts/verify.ps1
    pwsh -File scripts/verify.ps1 -SkipApi:$false -Page https://xn--wqv704g2uc.com   # 顺带验 Cloudflare 后端
#>
[CmdletBinding()]
param(
    [string]$Domain = "xiaowulai-s.github.io",
    [string]$Page   = "",
    [switch]$SkipApi = $true
)

$ErrorActionPreference = "Continue"
$script:pass = 0
$script:fail = 0

function Section($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Ok($m)   { $script:pass++; Write-Host "  [PASS] $m" -ForegroundColor Green }
function No($m)   { $script:fail++; Write-Host "  [FAIL] $m" -ForegroundColor Red }
function Info($m) { Write-Host "  [INFO] $m" -ForegroundColor DarkGray }

function Curl([string[]]$a) { (& curl.exe -s -m 25 @a 2>&1) -join "`n" }

$Base = if ($Page) { $Page.TrimEnd("/") } else { "https://$Domain/Personal-info" }

# ── 1. NS ───────────────────────────────────────────────────
if (-not $Page) {
    Section "1. NS 委派"
    try {
        $ns = (Resolve-DnsName $Domain -Type NS -Server 8.8.8.8 -ErrorAction Stop).NameHost
        $ns | ForEach-Object { Info "NS: $_" }
        if ($ns -match '\.ns\.cloudflare\.com$') { Ok "NS 已交给 Cloudflare" }
        else { No "NS 不是 Cloudflare —— 回 Dynadot 改 Name Servers" }
    } catch { No "NS 查询失败：$($_.Exception.Message)" }

    Section "2. 根域解析"
    try {
        $a = (Resolve-DnsName $Domain -Type A -Server 8.8.8.8 -ErrorAction Stop |
              Where-Object IPAddress).IPAddress
        $a | ForEach-Object { Info "A: $_" }
        if ($a -match '^(104\.|172\.6[4-9]\.|172\.7[0-1]\.|188\.114\.|197\.234\.|162\.15[89]\.)') {
            Ok "解析到 Cloudflare 边缘（橙云已开）"
        } elseif ($a) { Info "有解析但不在常见 Cloudflare 段" } else { No "无 A 记录" }
    } catch { No "A 查询失败：$($_.Exception.Message)" }

    Section "3. www"
    try {
        $w = Resolve-DnsName "www.$Domain" -Server 8.8.8.8 -ErrorAction Stop |
             Where-Object { $_.NameHost -or $_.IPAddress }
        if ($w) { Ok "www 已配置" } else { No "www 无记录" }
    } catch { No "www 查询失败：$($_.Exception.Message)" }

    Section "4. HTTP → HTTPS"
    $h = Curl @("-I", "http://$Domain")
    if ($h -match 'HTTP/\S+\s+(301|302|307|308)' -and $h -match '(?i)location:\s*https://') {
        Ok "HTTP 已跳转 HTTPS"
    } else {
        No "HTTP 未跳转 —— Cloudflare → SSL/TLS → Always Use HTTPS"
    }
}

# ── 5. 静态路由 ─────────────────────────────────────────────
Section "5. 静态页面"
$routes = @("/", "/works/", "/gallery/", "/log/", "/contact/", "/model/", "/cute/index.html")
foreach ($r in $routes) {
    $code = Curl @("-sL", "-o", "NUL", "-w", "%{http_code}", "$Base$r")
    if ($code -eq "200") { Ok "$r → 200" } else { No "$r → $code" }
}

$pageHtml = Curl @("-sL", "$Base/")
if ($pageHtml -match 'HOUXIXI|侯永志|西西酱|是西西呀') { Ok "首页内容命中（HOUXIXI / 侯永志 / 西西酱）" }
else { No "首页内容不像本站 —— 可能旧版未更新或部署失败" }

$origin = ([uri]$Base).GetLeftPart([uri]::UriAuthority)
if ($pageHtml -match 'href="(/Personal-info/assets/[^"]+)"') {
    $asset = $Matches[1]
    $ac = Curl @("-sL", "-o", "NUL", "-w", "%{http_code}", "$origin$asset")
    if ($ac -eq "200") { Ok "资源子路径正确（$asset）" } else { No "资源 $asset → $ac，检查 vite base" }
} else { No "首页里找不到 /Personal-info/assets/ 引用" }

if ($pageHtml -match 'href="/assets/') { No "页面里仍有根路径 /assets/ —— vite.config.ts 的 base 没生效" }

$headers = Curl @("-sI", "$Base/")
if ($headers -match '(?i)^server:\s*github\.com') { Ok "响应头 server: github.com（GitHub Pages）" }
elseif ($headers -match '(?i)^server:\s*cloudflare') { Info "响应头 server: cloudflare（仍指向旧 Cloudflare 部署）" }

# ── 6. /api/* ───────────────────────────────────────────────
if (-not $SkipApi) {
    Section "6. Pages Functions 后端"

    foreach ($ep in @("board", "rate", "room", "forum")) {
        $raw = Curl @("-s", "-w", "`n__C__%{http_code}", "$Base/api/$ep")
        $code = if ($raw -match '__C__(\d+)$') { $Matches[1] } else { "?" }
        $body = ($raw -replace '__C__\d+$', '').Trim()
        if ($code -eq "200" -and $body -match '^[\[{]') { Ok "GET /api/$ep → 200 JSON" }
        elseif ($body -match 'KV not bound') { No "GET /api/$ep → KV 未绑定（绑 BOARD）" }
        else { No "GET /api/$ep → $code / $($body.Substring(0,[Math]::Min(80,$body.Length)))" }
    }

    $tmp = New-TemporaryFile
    '{"name":"verify","msg":"selfcheck"}' | Set-Content $tmp -Encoding utf8 -NoNewline
    $post = Curl @("-s", "-H", "content-type: application/json", "--data-binary", "@$($tmp.FullName)", "$Base/api/board")
    if ($post -match 'selfcheck') { Ok "POST /api/board 写入成功" } else { No "POST /api/board 失败：$($post.Substring(0,[Math]::Min(120,$post.Length)))" }

    '{"id":"verify","stars":5}' | Set-Content $tmp -Encoding utf8 -NoNewline
    $rate = Curl @("-s", "-H", "content-type: application/json", "--data-binary", "@$($tmp.FullName)", "$Base/api/rate")
    if ($rate -match '"verify"') { Ok "POST /api/rate 写入成功" } else { No "POST /api/rate 失败" }

    '{"mode":"chat","messages":[{"role":"user","content":"ping"}]}' | Set-Content $tmp -Encoding utf8 -NoNewline
    $chat = Curl @("-s", "-H", "content-type: application/json", "--data-binary", "@$($tmp.FullName)", "$Base/api/chat")
    if ($chat -match 'ZHIPU_API_KEY not configured') { Info "ZHIPU_API_KEY 未配置 —— AI 不会回话（线上要在 Pages → Settings 里加 Secret）" }
    elseif ($chat -match '"reply"') { Ok "AI 对话可用" }
    else { Info "chat 返回：$($chat.Substring(0,[Math]::Min(120,$chat.Length)))" }
    Remove-Item $tmp -Force

    Section "7. _routes.json 是否生效"
    $nf = Curl @("-s", "-o", "NUL", "-w", "%{http_code}", "$Base/api/__nope__")
    if ($nf -eq "404") { Ok "/api/__nope__ → 404（Functions 接管正常）" }
    else { Info "/api/__nope__ → $nf（Pages 默认行为，非致命）" }
}

# ── 8. 证书 ─────────────────────────────────────────────────
Section "8. TLS 证书"
$ssl = Curl @("--noproxy", "*", "-s", "-o", "NUL", "-w", "%{ssl_verify_result}", "$Base/")
if ($ssl -eq "0") { Ok "TLS 校验通过（ssl_verify_result=0）" }
elseif ($ssl) { No "TLS 校验异常，ssl_verify_result=$ssl" }
else { Info "跳过：本机走系统代理，curl 未直连" }

$issuer = Curl @("--noproxy", "*", "-s", "-o", "NUL", "-w", "%{scheme} %{http_code}", "$Base/")
if ($issuer -match '^https 200') { Ok "HTTPS 直接返回 200" }

# ── 汇总 ────────────────────────────────────────────────────
Write-Host "`n================ 汇总 ================" -ForegroundColor Cyan
Write-Host "  通过: $script:pass" -ForegroundColor Green
Write-Host "  失败: $script:fail" -ForegroundColor $(if ($script:fail) { "Red" } else { "DarkGray" })
Write-Host $(if ($script:fail -eq 0) { "  结论: 全链路打通。" } else { "  结论: 按 FAIL 项逐条处理。" })
Write-Host "======================================" -ForegroundColor Cyan
exit $script:fail
