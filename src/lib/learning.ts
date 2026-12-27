import "server-only";
import { randomInt } from "node:crypto";
import { q, one, tx, type Q, type Row } from "./db";
import { isAdmin, type User } from "./auth";
import { getSettings } from "./settings";

/** SQL condition: may this person open course c? Admins see everything. */
export const visible = (u: User, params: unknown[]) => {
  if (isAdmin(u)) return "true";
  params.push(u.unit_id, u.department); const n = params.length;
  return `c.published and exists(select 1 from course_units v where v.course_id=c.id and v.unit_id=$${n - 1}) and (c.departments='{}' or $${n}=any(c.departments))`;
};
const CARD = `c.id,c.slug,c.title,c.description,c.instructor,c.level,c.duration_min,c.thumbnail,c.published,c.sort,k.name category,
 (select count(*)::int from lessons l where l.course_id=c.id) lessons,
 exists(select 1 from exams x where x.course_id=c.id and x.published) has_exam`;
const MINE = `e.enrolled_at,e.completed_at,e.last_lesson_id,e.last_viewed,
 (select count(*)::int from lessons l join lesson_progress p on p.lesson_id=l.id and p.user_id=$1 where l.course_id=c.id and p.completed_at is not null) done`;

export async function listCourses(u: User, f: { q?: string; category?: string; unit?: string; level?: string; mine?: string; page?: number; size?: number } = {}) {
  const p: unknown[] = [u.id, u.unit_id]; const w = [visible(u, p)];
  if (f.q) { p.push(`%${f.q}%`); w.push(`(c.title ilike $${p.length} or c.description ilike $${p.length})`); }
  if (f.category) { p.push(f.category); w.push(`k.name=$${p.length}`); }
  if (f.level) { p.push(f.level); w.push(`c.level=$${p.length}`); }
  if (f.unit) { p.push(f.unit); w.push(`exists(select 1 from course_units y where y.course_id=c.id and y.unit_id=$${p.length})`); }
  if (f.mine === "active") w.push("e.id is not null and e.completed_at is null");
  if (f.mine === "done") w.push("e.completed_at is not null");
  if (f.mine === "mandatory") w.push("m.mandatory");
  if (f.mine === "new") w.push("e.id is null");
  const from = `from courses c left join categories k on k.id=c.category_id left join enrollments e on e.course_id=c.id and e.user_id=$1 left join course_units m on m.course_id=c.id and m.unit_id=$2 where ${w.join(" and ")}`;
  const size = f.size ?? 12, page = Math.max(1, f.page ?? 1);
  const rows = await q(`select ${CARD},${MINE},m.mandatory,m.due_date::text due ${from} order by (e.id is not null and e.completed_at is null) desc,m.mandatory desc nulls last,c.sort,c.title limit ${size} offset ${(page - 1) * size}`, p);
  const total = (await one(`select count(*)::int n ${from}`, p))!.n as number;
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / size)) };
}
export async function getCourse(u: User, slug: string) {
  const p: unknown[] = [u.id, u.unit_id, slug];
  return one(`select ${CARD},${MINE},c.objectives,c.departments,c.certificate_enabled,c.approved_notes<>'' has_notes,m.mandatory,m.due_date::text due from courses c left join categories k on k.id=c.category_id left join enrollments e on e.course_id=c.id and e.user_id=$1 left join course_units m on m.course_id=c.id and m.unit_id=$2 where c.slug=$3 and ${visible(u, p)}`, p);
}
export async function canSee(u: User, courseId: number) { const p: unknown[] = [courseId]; return !!(await one(`select 1 from courses c where c.id=$1 and ${visible(u, p)}`, p)); }
export const lessonsOf = (uid: number, courseId: number) => q("select l.*,p.completed_at,p.position,coalesce(cardinality(p.buckets),0)*5 watched,p.duration from lessons l left join lesson_progress p on p.lesson_id=l.id and p.user_id=$1 where l.course_id=$2 order by l.sort,l.id", [uid, courseId]);
export const enroll = (uid: number, courseId: number) => q("insert into enrollments(user_id,course_id) values($1,$2) on conflict do nothing", [uid, courseId]);

export async function notify(run: Q, users: number[], n: { kind: string; title: string; body?: string; href?: string; ref: string }) {
  if (users.length) await run("insert into notifications(user_id,kind,title,body,href,ref) select unnest($1::int[]),$2,$3,$4,$5,$6 on conflict(user_id,ref) do nothing", [users, n.kind, n.title, n.body ?? "", n.href ?? "", n.ref]);
}
const award = (run: Q, uid: number, kind: string, ref: string, pts: number) => run("insert into points(user_id,kind,ref,points) values($1,$2,$3,$4) on conflict do nothing", [uid, kind, ref, pts]);
export const newCode = () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; return `ACI-${new Date().getFullYear()}-${Array.from({ length: 8 }, () => a[randomInt(a.length)]).join("")}`; };

/** Marks the course complete once every lesson is done and the published examination, if any, is passed. Issues the certificate. */
export async function refreshCompletion(uid: number, courseId: number) {
  await tx(async (run) => {
    const [r] = await run(`select e.completed_at,c.title,c.slug,c.certificate_enabled cert,
      (select count(*)::int from lessons where course_id=c.id) n,
      (select count(*)::int from lessons l join lesson_progress p on p.lesson_id=l.id and p.user_id=$1 and p.completed_at is not null where l.course_id=c.id) d,
      (select id from exams where course_id=c.id and published) exam,
      (select max(percent) from attempts a join exams x on x.id=a.exam_id where x.course_id=c.id and a.user_id=$1 and a.passed) best
      from enrollments e join courses c on c.id=e.course_id where e.user_id=$1 and e.course_id=$2 for update of e`, [uid, courseId]);
    if (!r || r.completed_at || !r.n || r.d < r.n || (r.exam && r.best == null)) return;
    await run("update enrollments set completed_at=now() where user_id=$1 and course_id=$2", [uid, courseId]);
    await award(run, uid, "course", String(courseId), 100);
    if (r.cert) {
      const code = newCode();
      const ins = await run("insert into certificates(code,user_id,course_id,percent) select $1,$2,$3,$4 where not exists(select 1 from certificates where user_id=$2 and course_id=$3) returning code", [code, uid, courseId, r.best]);
      if (ins.length) await notify(run, [uid], { kind: "certificate", title: `Certificate ready: ${r.title}`, body: "You can download it now.", href: "/certificates", ref: `cert:${code}` });
    }
  });
}
export async function completeLesson(uid: number, lessonId: number, courseId: number, declared = false) {
  const r = await q("update lesson_progress set completed_at=now(),self_declared=$3 where user_id=$1 and lesson_id=$2 and completed_at is null returning 1", [uid, lessonId, declared]);
  if (r.length) { await award(q, uid, "lesson", String(lessonId), 10); await refreshCompletion(uid, courseId); }
}
/** Adds watched 5-second blocks. The server caps them by real elapsed time (up to 2x speed), so skipping ahead does not count. */
export async function recordWatch(u: User, lessonId: number, b: { blocks: number[]; position: number; duration: number }) {
  const l = await one("select l.id,l.course_id,l.duration_sec,p.buckets,p.completed_at,p.duration,extract(epoch from now()-p.updated_at)::int gap from lessons l join lesson_progress p on p.lesson_id=l.id and p.user_id=$1 where l.id=$2", [u.id, lessonId]);
  if (!l) return { percent: 0, completed: false };
  if (isAdmin(u) && !l.duration_sec && b.duration > 0) await q("update lessons set duration_sec=$2 where id=$1", [lessonId, Math.round(b.duration)]);
  const dur = l.duration_sec ?? Math.max(l.duration ?? 0, Math.round(b.duration)); if (!(dur > 0) || dur > 86400) return { percent: 0, completed: !!l.completed_at };
  const have = new Set<number>(l.buckets), max = Math.ceil(dur / 5);
  const fresh = [...new Set(b.blocks)].filter((n) => Number.isInteger(n) && n >= 0 && n < max && !have.has(n)).slice(0, Math.ceil((Math.min(l.gap, 90) * 2) / 5) + 1);
  fresh.forEach((n) => have.add(n));
  await q("update lesson_progress set buckets=$3::int[],position=$4,duration=$5,updated_at=now() where user_id=$1 and lesson_id=$2", [u.id, lessonId, [...have].sort((a, b) => a - b), Math.max(0, Math.round(b.position)) || 0, dur]);
  const percent = Math.min(100, Math.round((have.size / max) * 100)); let completed = !!l.completed_at;
  if (!completed && percent >= (await getSettings()).watch_threshold) { await completeLesson(u.id, lessonId, l.course_id); completed = true; }
  return { percent, completed };
}

export async function myStats(uid: number) {
  return (await one(`select (select count(*)::int from enrollments where user_id=$1) enrolled,(select count(*)::int from enrollments where user_id=$1 and completed_at is not null) completed,
   (select coalesce(sum(cardinality(buckets))*5,0)::int from lesson_progress where user_id=$1) seconds,
   (select count(*)::int from certificates where user_id=$1 and revoked_at is null) certificates,
   (select coalesce(sum(points),0)::int from points where user_id=$1) points,
   (select count(*)::int from attempts where user_id=$1 and submitted_at is not null) exams,
   (select max(percent) from attempts where user_id=$1) best`, [uid]))!;
}
export const badges = (s: Row) => [
  ["First course", "Complete one course", s.completed >= 1], ["Steady learner", "Complete five courses", s.completed >= 5], ["Library regular", "Complete ten courses", s.completed >= 10],
  ["Full marks", "Score 100% in an examination", s.best === 100], ["Ten hours", "Learn for ten hours", s.seconds >= 36000], ["Thousand club", "Earn 1,000 points", s.points >= 1000],
] as [string, string, boolean][];
export const pendingExams = (u: User) => { const p: unknown[] = [u.id]; return q(`select x.id,x.title,c.title course,c.slug,x.duration_min,x.max_attempts,(select count(*)::int from attempts a where a.exam_id=x.id and a.user_id=$1) used,
  (x.require_lessons and exists(select 1 from lessons l where l.course_id=c.id and not exists(select 1 from lesson_progress p where p.lesson_id=l.id and p.user_id=$1 and p.completed_at is not null))) locked
  from exams x join courses c on c.id=x.course_id join enrollments e on e.course_id=c.id and e.user_id=$1 where x.published and ${visible(u, p)} and not exists(select 1 from attempts a where a.exam_id=x.id and a.user_id=$1 and a.passed) order by locked,c.sort`, p); };

/** Mandatory-course and calendar reminders. Safe to run often: each reminder is sent once. */
export async function runReminders() {
  if (!(await getSettings()).notify_reminders) return 0;
  const a = await q(`insert into notifications(user_id,kind,title,body,href,ref) select u.id,'reminder','Mandatory course due: '||c.title,'Please finish it by '||to_char(m.due_date,'DD Mon YYYY')||'.','/courses/'||c.slug,'due:'||c.id||':'||m.due_date from course_units m join courses c on c.id=m.course_id and c.published join users u on u.unit_id=m.unit_id and u.active and u.role in('employee','manager') where m.mandatory and m.due_date between current_date and current_date+7 and (c.departments='{}' or u.department=any(c.departments)) and not exists(select 1 from enrollments e where e.user_id=u.id and e.course_id=c.id and e.completed_at is not null) on conflict do nothing returning 1`);
  const b = await q(`insert into notifications(user_id,kind,title,body,href,ref) select u.id,case when v.kind='Examination' then 'exam' else 'reminder' end,'Coming up: '||v.title,to_char(v.starts_at at time zone 'Asia/Dhaka','DD Mon, HH12:MI AM')||case when v.place<>'' then ' · '||v.place else '' end,'/calendar','event:'||v.id from events v join users u on u.active and (v.unit_id is null or v.unit_id=u.unit_id) where v.starts_at between now() and now()+interval '2 days' on conflict do nothing returning 1`);
  await q("delete from snapshots where at<now()-make_interval(days=>$1)", [(await getSettings()).snapshot_days]);
  return a.length + b.length;
}
