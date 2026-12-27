"use client";
import { useEffect, useState } from "react";
export default function Err({ error }: { error: Error & { digest?: string } }) {
  const [setup, set] = useState<string | null>(null);
  useEffect(() => { fetch("/api/setup").then((r) => r.json()).then((j) => set(j.problem)).catch(() => {}); }, []);
  return <main className="grid min-h-[70dvh] place-items-center p-6 text-center"><div className="max-w-lg"><h1>{setup ? "Setup is not finished" : "This page did not load"}</h1><p className="mt-2 text-soft">{setup ?? "The problem is on our side. Your saved work is safe."}</p>{!setup && error.digest && <p className="mt-2 text-sm text-soft">Error number {error.digest}</p>}<button className="btn btn-primary mt-5" onClick={() => location.reload()}>Try again</button></div></main>;
}
