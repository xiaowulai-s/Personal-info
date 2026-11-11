// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (unless disabled),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Static build served from the domain root by Cloudflare Pages.
// base 必须是 "/"：站点现在挂在 https://郭权锐.com 根路径，
// 不再是 GitHub Pages 项目页的子路径 /Chanray/。
export default defineConfig({
  cloudflare: false,
  tanstackStart: {
    pages: [
      { path: "/" },
      { path: "/works" },
      { path: "/gallery" },
      { path: "/log" },
      { path: "/contact" },
    ],
    prerender: {
      enabled: true,
    },
    server: { entry: "server" },
  },
  vite: {
    base: "/",
  },
});
