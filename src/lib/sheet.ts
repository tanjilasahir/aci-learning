import "server-only";
import ExcelJS from "exceljs";
import { UserError } from "./auth";
export type Table = { title: string; columns: string[]; rows: (string | number | null)[][]; widths?: number[] };
export async function toXlsx(t: Table, extra?: (wb: ExcelJS.Workbook, ws: ExcelJS.Worksheet) => void) {
  const wb = new ExcelJS.Workbook(); wb.creator = "ACI Learning"; const ws = wb.addWorksheet(t.title.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }], pageSetup: { orientation: "landscape", fitToPage: true, fitToHeight: 0 } });
  ws.columns = t.columns.map((h, i) => ({ header: h, width: t.widths?.[i] ?? Math.min(44, Math.max(h.length + 3, ...t.rows.slice(0, 200).map((r) => String(r[i] ?? "").length + 2))) }));
  t.rows.forEach((r) => ws.addRow(r)); const h = ws.getRow(1); h.height = 24;
  h.eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B2347" } }; c.alignment = { vertical: "middle" }; });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: t.columns.length } }; extra?.(wb, ws);
  return Buffer.from(await wb.xlsx.writeBuffer());
}
// A leading = + - @ would run as a formula when the file is opened, so it is quoted.
const cell = (v: unknown) => { let s = String(v ?? ""); if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const toCsv = (t: Table) => "\ufeff" + [t.columns, ...t.rows].map((r) => r.map(cell).join(",")).join("\r\n");
function parseCsv(s: string) { const out: string[][] = [[]]; let c = "", quoted = false; s = s.replace(/^\ufeff/, ""); const push = () => { out[out.length - 1].push(c); c = ""; };
  for (let i = 0; i < s.length; i++) { const ch = s[i]; if (quoted) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else quoted = false; } else c += ch; } else if (ch === '"') quoted = true; else if (ch === ",") push(); else if (ch === "\n") { push(); out.push([]); } else if (ch !== "\r") c += ch; } push(); return out; }
/** Reads the first sheet of an .xlsx, or a .csv, into rows keyed by lower-case heading. */
export async function readTable(f: File) {
  if (f.size > 4 * 1048576) throw new UserError("That file is larger than 4 MB. Split it into smaller files.");
  let rows: string[][];
  if (/\.csv$/i.test(f.name)) rows = parseCsv(await f.text());
  else if (/\.xlsx$/i.test(f.name)) { const wb = new ExcelJS.Workbook(); try { await wb.xlsx.load((await f.arrayBuffer()) as any); } catch { throw new UserError("That Excel file could not be opened. Save it again as .xlsx."); }
    rows = []; wb.worksheets[0]?.eachRow({ includeEmpty: false }, (r) => { const a: string[] = []; for (let i = 1; i <= r.cellCount; i++) a.push(r.getCell(i).text ?? ""); rows.push(a); });
  } else throw new UserError("Use an Excel (.xlsx) or CSV file.");
  const [h, ...b] = rows; if (!h) throw new UserError("That file is empty."); const keys = h.map((x) => x.trim().toLowerCase());
  return b.filter((r) => r.some((x) => x.trim())).map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])) as Record<string, string>);
}
