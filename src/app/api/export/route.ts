import { audit, getUser, isAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dayTime } from "@/lib/format";
import { tablePdf } from "@/lib/pdf";
import { reportTable } from "@/lib/reports";
import { toCsv, toXlsx, type Table } from "@/lib/sheet";
const send = (b: Buffer | Uint8Array | string, name: string, mime: string) => new Response(typeof b === "string" ? b : new Uint8Array(b), { headers: { "content-type": mime, "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" } });
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
export async function GET(req: Request) {
  const u = await getUser(); const p = Object.fromEntries(new URL(req.url).searchParams), kind = p.kind ?? "report", as = p.as ?? "xlsx";
  if (!u || u.must_change || !(isAdmin(u) || (u.role === "manager" && kind === "report"))) return new Response("Not allowed", { status: 403 });
  const today = new Date().toISOString().slice(0, 10);
  const units = (await q("select name from business_units order by sort")).map((x) => x.name as string);
  if (kind === "employee-template") return send(await toXlsx({ title: "Employees", columns: ["Staff ID", "Employee Name", "Email", "Business Unit", "Department", "Designation", "Manager Staff ID"], rows: [], widths: [16, 28, 28, 24, 22, 22, 20] }, (wb, ws) => lists(ws, wb.addWorksheet("Lists"), "D", units)), "employee-import-template.xlsx", XLSX);
  if (kind === "question-template") return send(await toXlsx({ title: "Questions", columns: ["Type", "Scenario", "Question", "Option A", "Option B", "Option C", "Option D", "Option E", "Option F", "Correct Answer", "Marks", "Explanation"], widths: [16, 34, 46, 22, 22, 22, 22, 16, 16, 18, 9, 34],
    rows: [["Single", "", "EXAMPLE ROW, delete before uploading: which letter comes first?", "A", "B", "C", "", "", "", "A", 1, ""], ["Multiple", "", "EXAMPLE ROW, delete before uploading: which are vowels?", "A", "B", "E", "", "", "", "A,C", 2, ""], ["True/False", "", "EXAMPLE ROW, delete before uploading: water is wet.", "", "", "", "", "", "", "True", 1, ""]] }, (wb, ws) => lists(ws, wb.addWorksheet("Lists"), "A", ["Single", "Multiple", "True/False"])), "question-bank-template.xlsx", XLSX);
  let t: Table;
  if (kind === "employees") t = { title: "Employees", columns: ["Staff ID", "Employee Name", "Email", "Role", "Business Unit", "Department", "Designation", "Manager Staff ID", "Status"], rows: (await q("select u.*,b.name unit,m.staff_id mgr from users u left join business_units b on b.id=u.unit_id left join users m on m.id=u.manager_id order by b.sort,u.name")).map((r) => [r.staff_id, r.name, r.email, r.role.replace("_", " "), r.unit, r.department, r.designation, r.mgr, r.active ? "Active" : "Inactive"]) };
  else t = await reportTable(p, isAdmin(u) ? undefined : u.id);
  await audit(u, `Exported ${kind}`, `${t.rows.length} rows, ${as.toUpperCase()}`); const name = `aci-learning-${kind}-${today}`;
  if (as === "csv") return send(toCsv(t), `${name}.csv`, "text/csv; charset=utf-8");
  if (as === "pdf" && t.widths) return send(await tablePdf(t, `ACI Learning · created ${dayTime(new Date())} · ${t.rows.length} records`), `${name}.pdf`, "application/pdf");
  return send(await toXlsx(t), `${name}.xlsx`, XLSX);
}
function lists(ws: any, s: any, col: string, vals: string[]) { vals.forEach((v) => s.addRow([v])); s.state = "hidden"; for (let r = 2; r <= 500; r++) ws.getCell(`${col}${r}`).dataValidation = { type: "list", allowBlank: true, formulae: [`Lists!$A$1:$A$${vals.length}`] }; }
