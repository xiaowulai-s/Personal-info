import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { animate, onScroll } from "animejs";
import { useScrollReveal, useSplitReveal, ScrambleHover, GlowOrb } from "@/components/Fx";

export const Route = createFileRoute("/log")({
  head: () => ({
    meta: [
      { title: "是西西呀" },
      { name: "description", content: "侯永志的成长与求学时间线。" },
      { property: "og:title", content: "是西西呀" },
    ],
  }),
  component: Log,
});

const ENTRIES = [
  {
    date: "2023.09.01",
    code: "0007",
    title: "VibeCode 纪元",
    body: "走进 AI 辅助编程时代，以 VibeCode 工作者的身份，把想法直接编译成会发光的现实。",
  },
  {
    date: "2019.09.01",
    code: "0006",
    title: "大学阶段开启",
    body: "进入大学，在新的专业方向和校园生活里继续为自己的坐标系扩容。",
  },
  {
    date: "2016.09.01",
    code: "0005",
    title: "高中信号接入",
    body: "进入高中，在更快的节奏里继续积累能量。",
  },
  {
    date: "2013.09.01",
    code: "0004",
    title: "初中阶段开启",
    body: "青春的第一段长线任务从这里展开。",
  },
  {
    date: "2007.09.01",
    code: "0003",
    title: "小学初启航",
    body: "开始把世界一点点写进自己的坐标系。",
  },
  {
    date: "2004.09.01",
    code: "0002",
    title: "幼儿园第一站",
    body: "人生里的第一批朋友、游戏和好奇心开始发光。",
  },
  {
    date: "2000.11.05",
    code: "0001",
    title: "西西上线",
    body: "这一天，属于侯永志的故事正式开始。",
  },
];

function Log() {
  useSplitReveal("#log-title", 100);
  useScrollReveal();

  // animate timeline line draw
  const lineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    animate(el, {
      scaleY: [0, 1],
      duration: 2000,
      ease: "out(3)",
      autoplay: onScroll({ target: el, sync: true, enter: "bottom-=100 top", leave: "top center" }),
    });
  }, []);

  return (
    <main className="relative bg-background pt-32 text-foreground">
      <section className="relative overflow-hidden border-b border-border/40 pb-20">
        <div className="absolute inset-0 bg-mecha-grid opacity-50" />
        <GlowOrb className="opacity-40" />
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="font-mono text-xs uppercase tracking-[0.4em] text-primary">
            // 04 — LOG
          </div>
          <h1
            id="log-title"
            className="mt-4 font-display text-[clamp(3rem,8vw,7rem)] font-black leading-[0.9] text-gradient text-glow"
          >
            TIMELINE
          </h1>
          <p data-reveal className="mt-6 max-w-2xl text-lg text-muted-foreground">
            从出生到求学，再到未来计划的时间坐标。由下至上，记录西西一路走来的关键节点。
          </p>
        </div>
      </section>

      <section className="relative mx-auto max-w-5xl px-6 py-20">
        <div className="relative">
          <div
            ref={lineRef}
            className="absolute left-[18px] top-0 h-full w-px origin-top bg-gradient-to-b from-primary via-accent to-transparent sm:left-1/2"
          />

          <ol className="space-y-12">
            {ENTRIES.map((e, i) => {
              const left = i % 2 === 0;
              return (
                <li
                  key={e.code}
                  data-reveal
                  className={`relative grid grid-cols-[40px_1fr] gap-4 sm:grid-cols-2 sm:gap-12 ${left ? "" : "sm:[&>*:first-child]:order-2"}`}
                >
                  {/* node */}
                  <div className="relative sm:hidden">
                    <Node />
                  </div>
                  <div className={`absolute left-1/2 top-2 hidden -translate-x-1/2 sm:block`}>
                    <Node />
                  </div>

                  <div className={`${left ? "sm:text-right sm:pr-12" : "sm:pl-12 sm:col-start-2"}`}>
                    <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-primary">
                      LOG · {e.code}
                    </div>
                    <div className="mt-1 font-display text-2xl font-bold">
                      <ScrambleHover text={e.title} className="text-gradient" />
                    </div>
                    <div className="mt-1 font-mono text-xs text-muted-foreground">{e.date}</div>
                    <p className="mt-3 text-foreground/80">{e.body}</p>
                  </div>

                  {/* spacer for opposite side */}
                  <div className="hidden sm:block" />
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </main>
  );
}

function Node() {
  return (
    <span className="relative block h-4 w-4 rotate-45 border border-primary bg-background shadow-[0_0_18px_var(--neon)]">
      <span className="absolute inset-1 bg-primary" />
      <span className="absolute -inset-1 animate-ping border border-primary/50" />
    </span>
  );
}
