import "server-only";
import { q, one, tx, type Row } from "./db";
import { isAdmin, UserError, type User } from "./auth";
import { canSee, notify, refreshCompletion } from "./learning";
import { getSettings } from "./settings";

const mix = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const VIOLATIONS: Record<string, string> = { tab_hidden: "Left the examination tab", focus_lost: "Switched to another window", fullscreen_exit: "Left full screen", camera_off: "Camera stopped", camera_on: "Camera started", returned: "Came back to the examination", copy: "Tried to copy or paste" };
const COUNTED = new Set(["tab_hidden", "focus_lost", "fullscreen_exit", "camera_off"]);

export async function examFor(u: User, examId: number) {
  const x = await one("select x.*,c.title course,c.slug from exams x join courses c on c.id=x.course_id where x.id=$1 and (x.published or $2)", [examId, isAdmin(u)]);
  if (!x || !(await canSee(u, x.course_id))) return null;
  await closeExpired(u.id);
  const history = await q("select id,started_at,submitted_at,score,total,percent,passed,auto_submitted from attempts where exam_id=$1 and user_id=$2 order by id desc", [examId, u.id]);
  const open = history.find((a) => !a.submitted_at), used = history.length;
  const left = (await one("select count(*)::int n from lessons l where course_id=$1 and not exists(select 1 from lesson_progress p where p.lesson_id=l.id and p.user_id=$2 and p.completed_at is not null)", [x.course_id, u.id]))!.n;
  const bank = (await one("select count(*)::int n from questions where exam_id=$1 and active", [examId]))!.n;
  const alt = await one("select status from alternatives where exam_id=$1 and user_id=$2", [examId, u.id]);
  const s = await getSettings(); const camera = x.camera && s.camera_allowed && alt?.status !== "approved";
  const block = open ? "" : history.some((a) => a.passed) ? "You have already passed this examination." : x.max_attempts && used >= x.max_attempts ? "You have used all your attempts. Ask the Training Team if you need another." : x.require_lessons && left ? `Finish ${left} more ${left === 1 ? "lesson" : "lessons"} to open this examination.` : !bank ? "This examination has no questions yet." : "";
  return { x, history, open, used, bank, alt: alt?.status as string | undefined, camera, snapshots: camera && s.snapshots, block, count: x.question_count ? Math.min(x.question_count, bank) : bank };
}
export async function startAttempt(u: User, examId: number, consent: boolean, cameraOn: boolean) {
  const e = await examFor(u, examId); if (!e) throw new UserError("This examination is not available to you.");
  if (e.open) return e.open.id as number; if (e.block) throw new UserError(e.block);
  if (!consent) throw new UserError("Read the rules and tick the box to continue.");
  if (e.camera && !cameraOn) throw new UserError("This examination needs your camera. Allow it, or ask for an alternative arrangement.");
  await q("insert into enrollments(user_id,course_id) values($1,$2) on conflict do nothing", [u.id, e.x.course_id]);
  const seen = new Set((await q("select jsonb_array_elements(paper)->>'q' q from attempts where exam_id=$1 and user_id=$2", [examId, u.id])).map((r) => +r.q));
  const all = await q("select id,options,marks,type from questions where exam_id=$1 and active order by id", [examId]);
  // Questions not met in earlier attempts come first, so the bank rotates between attempts.
  let set = e.x.question_count ? mix([...all]).sort((a, b) => +seen.has(a.id) - +seen.has(b.id)).slice(0, e.count) : all;
  set = e.x.shuffle_questions ? mix([...set]) : [...set].sort((a, b) => a.id - b.id);
  const paper = set.map((x) => { const o = (x.options as string[]).map((_, i) => i); return { q: x.id, o: e.x.shuffle_answers && x.type !== "truefalse" ? mix(o) : o }; });
  const r = await q("insert into attempts(exam_id,user_id,expires_at,paper,total,consent_at,camera_used) values($1,$2,now()+make_interval(mins=>$3),$4::jsonb,$5,now(),$6) on conflict do nothing returning id", [examId, u.id, e.x.duration_min, JSON.stringify(paper), set.reduce((n, x) => n + x.marks, 0), cameraOn]);
  return (r[0]?.id ?? (await one("select id from attempts where exam_id=$1 and user_id=$2 and submitted_at is null", [examId, u.id]))!.id) as number;
}
/** What the browser gets: no correct answers, and options known only by their place in this person's order. */
export async function attemptPaper(u: User, id: number) {
  await closeExpired(u.id);
  const a = await one("select a.*,extract(epoch from a.expires_at-now())::int remaining,x.title,x.max_violations,x.id exam from attempts a join exams x on x.id=a.exam_id where a.id=$1 and a.user_id=$2", [id, u.id]); if (!a) return null;
  if (a.submitted_at) return { done: true as const };
  const by = new Map((await q("select id,type,scenario,prompt,options,marks from questions where id=any($1::int[])", [a.paper.map((p: Row) => p.q)])).map((x) => [x.id, x]));
  const questions = a.paper.filter((p: Row) => by.has(p.q)).map((p: Row) => { const x = by.get(p.q)!; return { id: x.id as number, type: x.type as string, scenario: x.scenario as string, prompt: x.prompt as string, marks: x.marks as number, options: p.o.map((o: number, i: number) => ({ i, text: x.options[o] as string })) as { i: number; text: string }[] }; });
  const answers = Object.fromEntries(a.paper.filter((p: Row) => a.answers[p.q]).map((p: Row) => [p.q, a.answers[p.q].map((o: number) => p.o.indexOf(o))]));
  return { done: false as const, id, exam: a.exam as number, title: a.title as string, remaining: a.remaining as number, answers: answers as Record<string, number[]>, questions, camera: a.camera_used as boolean, violations: a.violations as number, max: a.max_violations as number };
}
export async function saveAnswer(u: User, id: number, question: number, picks: number[]) {
  const a = await one("select paper from attempts where id=$1 and user_id=$2 and submitted_at is null and expires_at>now()-interval '10 seconds'", [id, u.id]); if (!a) return false;
  const p = a.paper.find((x: Row) => x.q === question); if (!p || !Array.isArray(picks) || picks.some((i) => !Number.isInteger(i) || i < 0 || i >= p.o.length)) return false;
  await q("update attempts set answers=jsonb_set(answers,array[$2::text],$3::jsonb) where id=$1 and submitted_at is null", [id, String(question), JSON.stringify([...new Set(picks)].map((i) => p.o[i]))]); return true;
}
export async function logEvent(u: User, id: number, kind: string, detail = "") {
  if (!(kind in VIOLATIONS)) return null;
  const a = await one("select a.violations,x.max_violations from attempts a join exams x on x.id=a.exam_id where a.id=$1 and a.user_id=$2 and a.submitted_at is null", [id, u.id]); if (!a) return null;
  if ((await one("select count(*)::int n from attempt_events where attempt_id=$1", [id]))!.n > 400) return a.violations;
  await q("insert into attempt_events(attempt_id,kind,detail) values($1,$2,$3)", [id, kind, detail.slice(0, 200)]);
  if (!COUNTED.has(kind)) return a.violations;
  const n = (await one("update attempts set violations=violations+1 where id=$1 returning violations", [id]))!.violations;
  if (a.max_violations && n >= a.max_violations) await finish(id, true);
  return n as number;
}
export async function finish(id: number, auto = false) {
  const tell = (await getSettings()).notify_results;
  const r = await tx(async (run) => {
    const [a] = await run("select a.*,x.pass_mark,x.title,x.course_id from attempts a join exams x on x.id=a.exam_id where a.id=$1 and a.submitted_at is null for update of a", [id]); if (!a) return null;
    const qs = await run("select id,correct,marks from questions where id=any($1::int[])", [a.paper.map((p: Row) => p.q)]);
    const same = (x: number[], y: number[]) => x.length === y.length && x.every((v) => y.includes(v));
    const score = qs.reduce((n, x) => n + (same(a.answers[x.id] ?? [], x.correct) ? x.marks : 0), 0), pct = a.total ? Math.round((score / a.total) * 100) : 0, passed = pct >= a.pass_mark;
    await run("update attempts set submitted_at=least(now(),expires_at),score=$2,percent=$3,passed=$4,auto_submitted=$5 where id=$1", [id, score, pct, passed, auto]);
    if (passed) await run("insert into points(user_id,kind,ref,points) values($1,'exam',$2,50) on conflict do nothing", [a.user_id, String(a.exam_id)]);
    if (tell) await notify(run, [a.user_id], { kind: "result", title: `${passed ? "Passed" : "Not passed"}: ${a.title}`, body: `You scored ${score} of ${a.total} (${pct}%).`, href: `/results/${id}`, ref: `result:${id}` });
    return a;
  });
  if (r) await refreshCompletion(r.user_id, r.course_id);
}
/** Papers whose time ran out are marked with the answers saved so far, even if the browser was closed. */
export async function closeExpired(uid?: number) { for (const a of await q(`select id from attempts where submitted_at is null and expires_at<now()-interval '12 seconds' ${uid ? "and user_id=" + Number(uid) : ""} limit 50`)) await finish(a.id, true); }
