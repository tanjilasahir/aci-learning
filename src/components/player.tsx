"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink } from "lucide-react";
import type { Video } from "@/lib/video";
import { Bar } from "./ui";
let api: Promise<any> | undefined;
const youtube = () => (api ??= new Promise((ok, no) => { const w = window as any; if (w.YT?.Player) return ok(w.YT); const old = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { old?.(); ok(w.YT); }; const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = () => { api = undefined; s.remove(); no(new Error("blocked")); }; document.head.append(s); }));
/** Counts only the parts that really played. Opening the page, or dragging to the end, does not count. */
export function Player({ lesson, video, title, start, percent: p0, done: d0, threshold }: { lesson: number; video: Video; title: string; start: number; percent: number; done: boolean; threshold: number }) {
  const [pc, setPc] = useState(p0), [done, setDone] = useState(d0), [err, setErr] = useState(""), box = useRef<HTMLDivElement>(null), el = useRef<HTMLVideoElement>(null), r = useRouter();
  const st = useRef({ blocks: new Set<number>(), sent: 0, pos: start, dur: 0, busy: false, done: d0 });
  const flush = useCallback(async (last = false) => { const s = st.current; if (!s.dur || (s.busy && !last) || !s.blocks.size) return; s.busy = true;
    try { const q = await fetch("/api/progress", { method: "POST", keepalive: last, headers: { "content-type": "application/json" }, body: JSON.stringify({ lesson, blocks: [...s.blocks].slice(-5000), position: s.pos, duration: s.dur }) }); if (q.ok) { const j = await q.json(); setPc(j.percent); if (j.completed && !s.done) { s.done = true; setDone(true); r.refresh(); } setErr(""); } else if (q.status === 401) setErr("You have been signed out, so progress is not being saved. Sign in again."); } catch { setErr("No connection. Your progress will be saved when you are back online."); } finally { s.busy = false; } }, [lesson, r]);
  const tick = useCallback((t: number, d: number) => { const s = st.current; s.pos = t; s.dur = d; if (d > 0) s.blocks.add(Math.min(Math.floor(t / 5), Math.ceil(d / 5) - 1)); }, []);
  useEffect(() => { const i = setInterval(() => flush(), 10_000), h = () => document.visibilityState === "hidden" && flush(true); document.addEventListener("visibilitychange", h); return () => { clearInterval(i); document.removeEventListener("visibilitychange", h); flush(true); }; }, [flush]);
  useEffect(() => {
    if (video?.kind !== "youtube") return; let pl: any, t: any, dead = false; const host = document.createElement("div"); box.current!.append(host);
    youtube().then((YT) => { if (dead) return; pl = new YT.Player(host, { host: "https://www.youtube-nocookie.com", width: "100%", height: "100%", videoId: video.id, playerVars: { rel: 0, playsinline: 1, start: Math.floor(start), origin: location.origin }, events: { onStateChange: (e: any) => { clearInterval(t); if (e.data === 1) t = setInterval(() => tick(pl.getCurrentTime(), pl.getDuration()), 1000); else if (e.data === 2 || e.data === 0) flush(); }, onError: () => setErr("YouTube will not play this video here. The owner may have blocked embedding. Tell the Training Team.") } }); }).catch(() => setErr("YouTube could not be reached from this network. Check your connection, or ask IT whether YouTube is blocked."));
    return () => { dead = true; clearInterval(t); pl?.destroy?.(); box.current?.replaceChildren(); };
  }, [video, start, tick, flush]);
  return <div>
    <div className="overflow-hidden rounded-2xl bg-deep"><div ref={box} className="aspect-video [&_iframe]:size-full" suppressHydrationWarning>{video?.kind === "file" ? <video ref={el} src={video.src} controls playsInline controlsList="nodownload" className="size-full" onLoadedMetadata={(e) => { if (start && start < e.currentTarget.duration - 5) e.currentTarget.currentTime = start; }} onTimeUpdate={(e) => !e.currentTarget.paused && tick(e.currentTarget.currentTime, e.currentTarget.duration)} onPause={() => flush()} onEnded={() => flush()} onError={() => setErr("This video could not be played. Tell the Training Team.")} /> : video?.kind === "frame" ? <iframe src={video.src} title={title} allow="fullscreen; picture-in-picture" allowFullScreen /> : null}</div></div>
    {err && <p role="alert" className="mt-3 rounded-xl bg-sand p-3 text-sm font-medium text-amber">{err}{video?.kind === "youtube" && <a className="ml-2 inline-flex items-center gap-1 underline" target="_blank" rel="noreferrer" href={`https://youtu.be/${video.id}`}>Open on YouTube<ExternalLink size={14} aria-hidden /></a>}</p>}
    {video?.kind !== "frame" && <div className="mt-3">{done ? <p className="flex items-center gap-2 font-semibold text-forest"><CheckCircle2 size={20} aria-hidden />Lesson completed</p> : <><Bar value={pc} label="Watched" /><p className="mt-1.5 text-sm text-soft">{pc}% watched. The lesson completes at {threshold}%. Skipped parts do not count.</p></>}</div>}
  </div>;
}
