import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import { one, type Row } from "./db";
import type { Table } from "./sheet";
import { day } from "./format";
import type { Settings } from "./settings";
const NAVY = rgb(0.043, 0.137, 0.278), GREEN = rgb(0, 0.65, 0.365), GREY = rgb(0.36, 0.42, 0.5), LINE = rgb(0.85, 0.89, 0.93);
const root = (p: string) => path.join(/*turbopackIgnore: true*/ process.cwd(), p);
async function start() { const d = await PDFDocument.create(); d.registerFontkit(fontkit); const [r, b] = await Promise.all(["Regular", "SemiBold"].map((w) => readFile(root(`assets/HindSiliguri-${w}.ttf`)))); return { d, r: await d.embedFont(r, { subset: false }), b: await d.embedFont(b, { subset: false }) }; }
const mid = (p: PDFPage, t: string, y: number, size: number, f: PDFFont, color = NAVY) => { const max = p.getWidth() - 170; let s = size; while (f.widthOfTextAtSize(t, s) > max && s > 8) s -= 0.5; p.drawText(t, { x: (p.getWidth() - f.widthOfTextAtSize(t, s)) / 2, y, size: s, font: f, color }); };
async function image(d: PDFDocument, ref: string) {
  const up = ref.match(/^\/files\/([\w-]+)/); let b: Uint8Array;
  if (up) { const f = await one("select data,mime from files where id=$1", [up[1]]); if (!f || !/png|jpeg/.test(f.mime)) return null; b = new Uint8Array(f.data); } else b = new Uint8Array(await readFile(root(`public${ref}`)));
  return b[0] === 0x89 ? d.embedPng(b) : d.embedJpg(b);
}
export async function certificatePdf(c: Row, s: Settings, origin: string) {
  const { d, r, b } = await start(); const p = d.addPage([842, 595]), W = 842;
  p.drawRectangle({ x: 0, y: 0, width: W, height: 595, color: rgb(1, 1, 1) });
  // Wave bands along the foot, after the landscape in the ACI mark.
  const wave = (y: number, a: number, ph: number, color: any, o: number) => { let q = `M0 ${-y}`; for (let x = 0; x <= W; x += 6) q += ` L${x} ${-(y + Math.sin(x / 118 + ph) * a + Math.sin(x / 57 + ph * 2) * a * 0.35)}`; p.drawSvgPath(`${q} L${W} 0 L0 0 Z`, { x: 0, y: 0, color, opacity: o }); };
  wave(74, 17, 0.4, GREEN, 0.16); wave(54, 15, 1.7, GREEN, 0.5); wave(34, 12, 3.1, NAVY, 1);
  p.drawRectangle({ x: 24, y: 24, width: W - 48, height: 547, borderColor: LINE, borderWidth: 1 });
  const logo = await image(d, s.main_logo || "/brand/aci.png"); if (logo) { const k = logo.scaleToFit(150, 74); p.drawImage(logo, { x: (W - k.width) / 2, y: 474, width: k.width, height: k.height }); }
  mid(p, s.cert_heading, 424, 31, b); mid(p, "This certifies that", 392, 12.5, r, GREY); mid(p, c.name, 350, 33, b, rgb(0, 0.48, 0.27));
  mid(p, [`Staff ID ${c.staff_id}`, c.unit].filter(Boolean).join("   ·   "), 327, 11.5, r, GREY); mid(p, "has successfully completed", 298, 12.5, r, GREY); mid(p, c.course, 262, 23, b);
  mid(p, [`Completed ${day(c.issued_at)}`, s.cert_show_score && c.percent != null ? `Examination result ${c.percent}%` : ""].filter(Boolean).join("   ·   "), 236, 11.5, r, GREY);
  p.drawLine({ start: { x: 92, y: 146 }, end: { x: 292, y: 146 }, thickness: 1, color: NAVY });
  if (s.cert_signature_name) p.drawText(s.cert_signature_name, { x: 92, y: 152, size: 12, font: b, color: NAVY }); p.drawText(s.cert_signatory, { x: 92, y: 130, size: 10, font: r, color: GREY });
  const url = `${origin}/verify/${c.code}`; const qr = await d.embedPng(await QRCode.toBuffer(url, { margin: 1, width: 300, color: { dark: "#0B2347" } }));
  p.drawImage(qr, { x: 686, y: 124, width: 66, height: 66 }); const rt = (t: string, y: number, f: PDFFont, z: number, cl = GREY) => p.drawText(t, { x: 678 - f.widthOfTextAtSize(t, z), y, size: z, font: f, color: cl });
  rt("Certificate ID", 168, r, 9); rt(c.code, 153, b, 11.5, NAVY); rt("Scan to verify", 138, r, 9);
  if (c.revoked_at) mid(p, "REVOKED", 210, 40, b, rgb(0.75, 0.1, 0.1));
  d.setTitle(`${c.course}: ${c.name}`); return d.save();
}
export async function tablePdf(t: Table, note: string) {
  const { d, r, b } = await start(); const W = 1190, H = 842, M = 34, rowH = 19; const w = t.widths!, sum = w.reduce((a, x) => a + x, 0), cw = w.map((x) => (x / sum) * (W - M * 2));
  const fit = (s: string, f: PDFFont, max: number) => { if (f.widthOfTextAtSize(s, 8.2) <= max) return s; while (s && f.widthOfTextAtSize(s + "…", 8.2) > max) s = s.slice(0, -1); return s + "…"; };
  const per = Math.floor((H - 150) / rowH), pages = Math.max(1, Math.ceil(t.rows.length / per));
  for (let n = 0; n < pages; n++) { const p = d.addPage([W, H]); p.drawText(t.title, { x: M, y: H - 52, size: 19, font: b, color: NAVY }); p.drawText(note, { x: M, y: H - 70, size: 9.5, font: r, color: GREY }); const pg = `Page ${n + 1} of ${pages}`; p.drawText(pg, { x: W - M - r.widthOfTextAtSize(pg, 9), y: 24, size: 9, font: r, color: GREY });
    const row = (cells: unknown[], y: number, f: PDFFont, color: any) => { let x = M; cells.forEach((v, i) => { p.drawText(fit(String(v ?? "–"), f, cw[i] - 8), { x: x + 4, y: y + 6, size: 8.2, font: f, color }); x += cw[i]; }); };
    let y = H - 104; p.drawRectangle({ x: M, y, width: W - M * 2, height: rowH, color: NAVY }); { let x = M; t.columns.forEach((c, i) => { const size = Math.min(8.2, (8.2 * (cw[i] - 6)) / b.widthOfTextAtSize(c, 8.2)); p.drawText(c, { x: x + 4, y: y + 6, size, font: b, color: rgb(1, 1, 1) }); x += cw[i]; }); }
    for (const x of t.rows.slice(n * per, (n + 1) * per)) { y -= rowH; row(x, y, r, NAVY); p.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE }); } }
  d.setTitle(t.title); return d.save();
}
