"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
const Scene = dynamic(() => import("./landscape-scene"), { ssr: false });
/** Loads the 3D scene only when it is near the screen, and pauses it when it is not. */
export function Landscape({ className }: { className?: string }) {
  const r = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false), [on, setOn] = useState(false), [calm, setCalm] = useState(false);
  useEffect(() => { setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches); const o = new IntersectionObserver(([e]) => { setOn(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: "200px" }); o.observe(r.current!); return () => o.disconnect(); }, []);
  return <div ref={r} aria-hidden className={className}>{seen && <Scene run={on && !calm} />}</div>;
}
