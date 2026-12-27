"use client";
import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
/** Opening shot. Plays once and rests on the ACI sign. */
export function HeroVideo({ wide, tall }: { wide: string; tall: string }) {
  const v = useRef<HTMLVideoElement>(null), [st, set] = useState<"play" | "pause" | "end">("pause"), [src, setSrc] = useState(""), [still, setStill] = useState(false), [port, setPort] = useState(false);
  useEffect(() => { const p = matchMedia("(max-aspect-ratio: 4/5)").matches; setPort(p); if (matchMedia("(prefers-reduced-motion: reduce)").matches) setStill(true); else setSrc(p ? tall : wide); }, [wide, tall]);
  useEffect(() => { if (src) v.current?.play().catch(() => {}); }, [src]);
  const own = src.startsWith("/media/"); const I = st === "play" ? Pause : st === "end" ? RotateCcw : Play, label = st === "play" ? "Pause video" : st === "end" ? "Play again" : "Play video";
  return <>
    {still ? <img src={`/media/hero${port ? "-portrait" : ""}-last.jpg`} alt="" className="absolute inset-0 size-full object-cover" /> : <video ref={v} src={src || undefined} poster={own || !src ? (port ? "/media/hero-portrait-first.jpg" : "/media/hero-first.jpg") : undefined} muted playsInline preload="auto" aria-label="Drone view flying down to the ACI office" onPlay={() => set("play")} onPause={() => set("pause")} onEnded={() => set("end")} className="absolute inset-0 size-full object-cover object-[62%_50%]" />}
    {!still && <button onClick={() => { const e = v.current!; e.paused ? e.play() : e.pause(); }} aria-label={label} title={label} className="glass absolute right-4 bottom-6 z-10 grid size-12 place-items-center rounded-full text-white sm:right-8 sm:bottom-10"><I size={19} aria-hidden /></button>}
  </>;
}
