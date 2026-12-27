"use client";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Download, Loader2 } from "lucide-react";
import type { State } from "@/lib/actions/run";
type Action = (s: State, f: FormData) => Promise<State>;
function useAct(action: Action, after?: () => void) {
  const [s, act, busy] = useActionState(action, null); 
  useEffect(() => { if (s && !s.error) after?.(); }, [s]); // eslint-disable-line
  return [s, act, busy] as const;
}
export function Note({ s }: { s: State }) {
  if (!s?.ok && !s?.error) return null; const bad = !!s.error;
  return <div role={bad ? "alert" : "status"} className={`flex gap-2.5 rounded-xl p-3 text-sm font-medium ${bad ? "bg-rose text-red" : "bg-mint text-forest"}`}>{bad ? <AlertCircle size={19} className="shrink-0" aria-hidden /> : <CheckCircle2 size={19} className="shrink-0" aria-hidden />}<span className="min-w-0 break-words">{s.error ?? s.ok}{s.download && <a className="mt-2 flex items-center gap-1.5 underline" download={s.download.name} href={`data:text/csv;charset=utf-8,${encodeURIComponent(s.download.text)}`}><Download size={16} aria-hidden />Download {s.download.name}</a>}</span></div>;
}
export function ActionForm({ action, submit = "Save", tone = "primary", reset, className = "grid gap-4", children, full }: { action: Action; submit?: React.ReactNode; tone?: string; reset?: boolean; className?: string; children?: React.ReactNode; full?: boolean }) {
  const ref = useRef<HTMLFormElement>(null); const [s, act, busy] = useAct(action, () => reset && ref.current?.reset());
  // onSubmit keeps typed values in place when the server reports a problem.
  return <form ref={ref} className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter); startTransition(() => act(f)); }}>{children}<Note s={s} /><div><button className={`btn btn-${tone} ${full ? "w-full" : ""}`} disabled={busy}>{busy && <Loader2 size={18} className="animate-spin" aria-hidden />}{submit}</button></div></form>;
}
export function ActionButton({ action, children, confirm, className = "btn btn-line btn-sm", label }: { action: Action; children: React.ReactNode; confirm?: string; className?: string; label?: string }) {
  const [ask, setAsk] = useState(false); const [s, act, busy] = useAct(action);
  return <div className="inline-grid max-w-full gap-2">{ask ? <form action={(f) => { setAsk(false); act(f); }} className="rounded-xl border border-red/40 bg-rose p-3 text-left text-sm whitespace-normal"><p className="font-medium text-ink">{confirm}</p><div className="mt-2 flex gap-2"><button className="btn btn-sm bg-red text-white">{children}</button><button type="button" className="btn btn-sm btn-line" onClick={() => setAsk(false)}>Cancel</button></div></form> : <form action={act}><button type={confirm ? "button" : "submit"} onClick={confirm ? () => setAsk(true) : undefined} className={className} disabled={busy} aria-label={label}>{busy && <Loader2 size={16} className="animate-spin" aria-hidden />}{children}</button></form>}<Note s={s} /></div>;
}
/** Filter bar: applies as soon as something changes. */
export function Filters({ children, className }: { children: React.ReactNode; className?: string }) {
  const r = useRouter(), ref = useRef<HTMLFormElement>(null), t = useRef<any>(null);
  const go = () => { const p = new URLSearchParams(); new FormData(ref.current!).forEach((v, k) => v && p.set(k, String(v))); r.replace(`?${p}`, { scroll: false }); };
  return <form ref={ref} role="search" className={className ?? "mb-5 flex flex-wrap items-end gap-3"} onSubmit={(e) => { e.preventDefault(); go(); }} onChange={(e) => { clearTimeout(t.current); t.current = setTimeout(go, (e.target as HTMLElement).getAttribute("type") === "search" ? 350 : 0); }}>{children}</form>;
}
export function Reveal({ label, children, open = false, small }: { label: React.ReactNode; children: React.ReactNode; open?: boolean; small?: boolean }) { const [o, set] = useState(open); return <div>{o ? <div className="card p-4 sm:p-5">{children}<button type="button" className="btn btn-sm btn-line mt-3" onClick={() => set(false)}>Close</button></div> : <button type="button" className={`btn btn-line ${small ? "btn-sm" : ""}`} onClick={() => set(true)}>{label}</button>}</div>; }
