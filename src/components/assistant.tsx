"use client";
import { useRef, useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
type M = { role: "user" | "assistant"; text: string };
export function Assistant({ slug, on }: { slug: string; on: boolean }) {
  const [ms, set] = useState<M[]>([]), [t, setT] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), end = useRef<HTMLDivElement>(null);
  if (!on) return <p className="text-sm text-soft">The learning assistant is not switched on yet. The Training Team can turn it on.</p>;
  const ask = async (q: string) => { if (!q.trim() || busy) return; const next: M[] = [...ms, { role: "user", text: q.trim() }]; set(next); setT(""); setErr(""); setBusy(true);
    try { const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, messages: next.slice(-19 + (next.length % 2 ? 0 : 1)) }) }), j = await r.json(); if (r.ok) set([...next, { role: "assistant", text: j.text }]); else { setErr(j.error); set(ms); setT(q); } } catch { setErr("No connection. Try again."); set(ms); setT(q); } finally { setBusy(false); setTimeout(() => end.current?.scrollIntoView({ block: "nearest" }), 50); } };
  return <div>{!ms.length && <div className="flex flex-wrap gap-2">{["Summarise this course", "Explain the hardest idea simply", "Give me five revision questions"].map((x) => <button key={x} className="btn btn-line btn-sm" onClick={() => ask(x)} disabled={busy}><Sparkles size={15} aria-hidden />{x}</button>)}</div>}
    <div aria-live="polite" className="max-h-96 overflow-y-auto">{ms.map((m, i) => <div key={i} className={`mt-3 w-fit max-w-[88%] rounded-2xl px-4 py-2.5 whitespace-pre-wrap ${m.role === "user" ? "ml-auto bg-ink text-white" : "bg-mist"}`}>{m.text}</div>)}{busy && <p className="mt-3 flex items-center gap-2 text-sm text-soft"><Loader2 size={16} className="animate-spin" aria-hidden />Thinking…</p>}<div ref={end} /></div>
    {err && <p role="alert" className="mt-3 text-sm font-medium text-red">{err}</p>}
    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(t); }}><label className="sr-only" htmlFor="ask">Your question</label><input id="ask" className="field" value={t} onChange={(e) => setT(e.target.value)} placeholder="Ask about this course" maxLength={2000} /><button className="btn btn-primary" disabled={busy || !t.trim()} aria-label="Send"><Send size={18} aria-hidden /></button></form><p className="hint">Answers come from an AI and can be wrong. Check important points with your trainer.</p></div>;
}
