"use client";
import { useState } from "react";
/** One measure across named items. */
export function Bars({ rows, unit = "", max }: { rows: { name: string; value: number; note?: string }[]; unit?: string; max?: number }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return <ul className="grid gap-3">{rows.map((r) => <li key={r.name} title={`${r.name}: ${r.value}${unit}${r.note ? ` (${r.note})` : ""}`} className="group"><div className="flex justify-between gap-3 text-sm"><span>{r.name}</span><span className="tabular-nums"><b>{r.value}{unit}</b>{r.note && <span className="text-soft"> {r.note}</span>}</span></div><div className="mt-1 h-3 rounded-r bg-mist"><div className="h-full rounded-r bg-blue transition-[filter] group-hover:brightness-110" style={{ width: `${(r.value / top) * 100}%` }} /></div></li>)}</ul>;
}
/** Two series by month. */
export function Months({ rows, a, b }: { rows: { label: string; a: number; b: number }[]; a: string; b: string }) {
  const [on, set] = useState<number | null>(null); const raw = Math.max(4, ...rows.flatMap((r) => [r.a, r.b])), step = Math.ceil(raw / 4 / (raw > 40 ? 5 : 1)) * (raw > 40 ? 5 : 1), top = step * 4;
  return <figure><div className="mb-3 flex gap-5 text-sm">{[[a, "bg-blue"], [b, "bg-leaf"]].map(([n, c]) => <span key={n} className="flex items-center gap-2"><i className={`size-3 rounded-sm ${c}`} />{n}</span>)}</div>
    <div className="relative ml-8 h-52">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${i * 25}%` }}><span className="absolute -top-2.5 -left-8 w-6 text-right text-xs text-soft tabular-nums">{i * step}</span></div>)}
      <div className="absolute inset-0 flex">{rows.map((r, i) => <button type="button" key={r.label} onMouseEnter={() => set(i)} onMouseLeave={() => set(null)} onFocus={() => set(i)} onBlur={() => set(null)} aria-label={`${r.label}: ${a} ${r.a}, ${b} ${r.b}`} className="relative flex h-full flex-1 items-end justify-center gap-0.5 rounded-none hover:bg-ink/[.035]">{[r.a, r.b].map((v, k) => <span key={k} className={`w-[26%] max-w-6 rounded-t ${k ? "bg-leaf" : "bg-blue"}`} style={{ height: `${(v / top) * 100}%` }} />)}
        {on === i && <span className="pointer-events-none absolute bottom-full z-10 -mb-8 rounded-lg bg-ink px-3 py-2 text-left text-xs whitespace-nowrap text-white shadow-lg"><b className="block">{r.label}</b>{a}: {r.a}<br />{b}: {r.b}</span>}</button>)}</div></div>
    <div className="mt-1.5 ml-8 flex text-xs text-soft">{rows.map((r) => <span key={r.label} className="flex-1 text-center">{r.label}</span>)}</div>
    <details className="mt-3 text-sm"><summary className="text-soft">View as table</summary><table className="table mt-1"><thead><tr><th>Month</th><th className="n">{a}</th><th className="n">{b}</th></tr></thead><tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td className="n">{r.a}</td><td className="n">{r.b}</td></tr>)}</tbody></table></details></figure>;
}
