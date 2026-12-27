const TZ = "Asia/Dhaka";
type D = string | Date | null | undefined;
const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...o }); return (d: D) => (d ? x.format(new Date(d)) : "–"); };
export const day = f({ day: "numeric", month: "short", year: "numeric" });
export const dayTime = f({ day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
export const time = f({ hour: "numeric", minute: "2-digit", hour12: true });
export const clock = f({ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
export const hours = (s: number) => (s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1).replace(/\.0$/, "")} h`);
export const mins = (m?: number | null) => (!m ? "" : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`);
/** datetime-local value (Dhaka time) to an ISO instant, and back. */
export const fromLocal = (v: string) => (v ? new Date(`${v}:00+06:00`).toISOString() : null);
export const toLocal = (d: D) => (d ? new Date(+new Date(d) + 6 * 3600_000).toISOString().slice(0, 16) : "");
export const lines = (v: unknown) => String(v ?? "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
export const commas = (v: unknown) => String(v ?? "").split(",").map((s) => s.trim()).filter(Boolean);
export const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
