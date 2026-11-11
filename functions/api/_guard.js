// Shared lightweight rate limiter for Pages Functions.
//
// Scope: per Cloudflare isolate, in-memory sliding window. It is intentionally
// zero-cost (no KV writes) — writing a counter to KV on every request would
// burn the free 1,000 writes/day quota and turn the limiter into a DoS vector.
// Trade-off: each isolate keeps its own counters, so the limit is approximate
// across multiple isolates. For hard limits use Cloudflare Rate Limiting or
// Durable Objects. All these endpoints are best-effort guest features.

const WINDOW_MS = 60_000;
const buckets = new Map();
const MAX_BUCKETS = 5000;

// Cloudflare sets CF-Connecting-IP itself; it cannot be spoofed by the client.
// X-Forwarded-For is only a fallback for local `wrangler pages dev`.
function clientIp(request) {
  const cf = request.headers?.get?.("CF-Connecting-IP");
  if (cf) return cf;
  const xf = request.headers?.get?.("X-Forwarded-For");
  if (xf) return xf.split(",")[0].trim();
  return "unknown";
}

function sweep(now) {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [key, hits] of buckets) {
    if (!hits.length || now - hits[hits.length - 1] >= WINDOW_MS) buckets.delete(key);
  }
}

/** Returns { ok: true } or { ok: false, retry: seconds }. */
export function limit(request, scope, max) {
  const key = `${scope}:${clientIp(request)}`;
  const now = Date.now();
  const hits = (buckets.get(key) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= max) {
    const retry = Math.max(1, Math.ceil((WINDOW_MS - (now - hits[0])) / 1000));
    buckets.set(key, hits);
    return { ok: false, retry };
  }
  hits.push(now);
  buckets.set(key, hits);
  sweep(now);
  return { ok: true };
}

export function tooMany(retry) {
  return new Response(JSON.stringify({ error: "rate limited, try again later" }), {
    status: 429,
    headers: {
      "Content-Type": "application/json",
      "Retry-After": String(retry),
      "Cache-Control": "no-store",
    },
  });
}
