import "server-only";
import { q, one } from "./db";
import { day } from "./format";
import type { Table } from "./sheet";
export type Filters = Record<string, string | undefined>;
const FROM = `from enrollments e join users u on u.id=e.user_id join courses c on c.id=e.course_id left join business_units b on b.id=u.unit_id
 left join exams x on x.course_id=c.id and x.published
 left join lateral (select submitted_at,score,total,percent,passed from attempts a where a.exam_id=x.id and a.user_id=u.id and a.submitted_at is not null order by a.passed desc,a.percent desc,a.id desc limit 1) a on true
 left join lateral (select code,revoked_at from certificates k where k.user_id=u.id and k.course_id=c.id order by id desc limit 1) k on true
 cross join lateral (select count(*)::int n,count(p.completed_at)::int d from lessons l left join lesson_progress p on p.lesson_id=l.id and p.user_id=u.id where l.course_id=c.id) l`;
function where(f: Filters, managerId?: number) {
  const p: unknown[] = [], w = ["true"]; const add = (s: string, v: unknown) => { p.push(v); w.push(s.replaceAll("?", `$${p.length}`)); };
  if (managerId) add("u.manager_id=?", managerId);
  if (f.q) add("(u.name ilike ? or u.staff_id ilike ?)", `%${f.q}%`); if (f.unit) add("u.unit_id=?", f.unit); if (f.dept) add("u.department=?", f.dept);
  if (f.course && /^\d+$/.test(f.course)) add("c.id=?", +f.course);
  const D = /^\d{4}-\d\d-\d\d$/; for (const [k, col, op] of [["ef", "e.enrolled_at", ">="], ["et", "e.enrolled_at", "<="], ["cf", "e.completed_at", ">="], ["ct", "e.completed_at", "<="]]) if (f[k] && D.test(f[k]!)) add(`(${col} at time zone 'Asia/Dhaka')::date${op}?::date`, f[k]);
  if (f.result === "pass") w.push("a.passed"); if (f.result === "fail") w.push("a.passed=false"); if (f.result === "none") w.push("a.passed is null");
  if (f.status === "done") w.push("e.completed_at is not null"); if (f.status === "open") w.push("e.completed_at is null");
  if (f.data === "real") w.push("not u.is_demo");
  return { p, w: w.join(" and ") };
}
const COLS = `u.id uid,u.name,u.staff_id,b.name unit,u.department,u.designation,c.title course,e.enrolled_at,e.completed_at,l.n lessons,l.d done,x.id exam,a.submitted_at,a.score,a.total,a.percent,a.passed,k.code,k.revoked_at`;
export async function report(f: Filters, o: { page?: number; size?: number; managerId?: number } = {}) {
  const { p, w } = where(f, o.managerId); const size = o.size ?? 25, page = Math.max(1, o.page ?? 1);
  const rows = await q(`select ${COLS} ${FROM} where ${w} order by e.enrolled_at desc,e.id desc ${o.size === 0 ? "" : `limit ${size} offset ${(page - 1) * size}`}`, p);
  const s = (await one(`select count(*)::int n,count(e.completed_at)::int done,count(*) filter(where a.passed)::int pass,count(*) filter(where a.passed=false)::int fail,count(distinct u.id)::int people ${FROM} where ${w}`, p))!;
  return { rows, total: s.n as number, summary: s, page, pages: Math.max(1, Math.ceil(s.n / (size || 1))) };
}
export async function reportTable(f: Filters, managerId?: number): Promise<Table> {
  const { rows } = await report(f, { size: 0, managerId });
  return { title: "Employee learning report", widths: [22, 14, 20, 17, 16, 28, 13, 13, 10, 13, 10, 8, 10, 22],
    columns: ["Employee Name", "Staff ID", "Business Unit", "Department", "Designation", "Course Name", "Enrollment Date", "Completion Date", "Progress", "Examination Date", "Obtained Marks", "Total Marks", "Pass/Fail", "Certificate Status"],
    rows: rows.map((r) => [r.name, r.staff_id, r.unit, r.department, r.designation, r.course, day(r.enrolled_at), r.completed_at ? day(r.completed_at) : "Pending", `${r.completed_at ? 100 : r.lessons ? Math.round((r.done / r.lessons) * 100) : 0}%`, r.submitted_at ? day(r.submitted_at) : r.exam ? "Not taken" : "No exam", r.score, r.total, r.passed == null ? "–" : r.passed ? "Pass" : "Fail", r.code ? (r.revoked_at ? `Revoked ${r.code}` : `Issued ${r.code}`) : "Not issued"]) };
}
