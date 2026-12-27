import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { pct } from "@/lib/format";
import { Card, Empty, Head, Stats } from "@/components/ui";
export const metadata = { title: "My team" };
/** Only people whose reporting manager is the signed-in user. */
export default async function Page() { const u = await requireUser(["manager"]); const t = await q(`select u.id,u.name,u.staff_id,u.department,count(e.id)::int enrolled,count(e.completed_at)::int done,
  (select count(*)::int from course_units m join courses c on c.id=m.course_id and c.published where m.unit_id=u.unit_id and m.mandatory and (c.departments='{}' or u.department=any(c.departments))) must,
  (select count(*)::int from course_units m join enrollments x on x.course_id=m.course_id and x.user_id=u.id and x.completed_at is not null where m.unit_id=u.unit_id and m.mandatory) mdone,
  (select count(*)::int from exams z join enrollments x on x.course_id=z.course_id and x.user_id=u.id where z.published and not exists(select 1 from attempts a where a.exam_id=z.id and a.user_id=u.id and a.passed)) pending
  from users u left join enrollments e on e.user_id=u.id where u.manager_id=$1 and u.active group by u.id order by u.name`, [u.id]); const s = (k: string) => t.reduce((n, r) => n + r[k], 0);
  return <><Head title="My team" text="Everyone who reports to you."><a className="btn btn-line" href="/api/export?as=xlsx">Download Excel</a><a className="btn btn-line" href="/api/export?as=pdf">Download PDF</a></Head>{t.length ? <><Stats items={[["People", t.length], ["Course completion", `${pct(s("done"), s("enrolled"))}%`], ["Mandatory training done", `${pct(s("mdone"), s("must"))}%`], ["Examinations to pass", s("pending")]]} /><Card title="Progress by person" className="mt-5"><div className="overflow-x-auto"><table className="table"><thead><tr><th>Name</th><th>Department</th><th className="n">Enrolled</th><th className="n">Completed</th><th className="n">Mandatory</th><th className="n">Exams to pass</th></tr></thead><tbody>{t.map((r) => <tr key={r.id}><td><Link className="link" href={`/team/${r.id}`}>{r.name}</Link><span className="block text-soft">{r.staff_id}</span></td><td>{r.department}</td><td className="n">{r.enrolled}</td><td className="n">{r.done}</td><td className={`n ${r.mdone < r.must ? "font-semibold text-amber" : ""}`}>{r.mdone} of {r.must}</td><td className="n">{r.pending}</td></tr>)}</tbody></table></div></Card></> : <Empty title="No one reports to you yet">The Training Team sets reporting managers.</Empty>}</>; }
