import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, FileText, PlayCircle } from "lucide-react";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getCourse, lessonsOf } from "@/lib/learning";
import { getSettings } from "@/lib/settings";
import { parseVideo } from "@/lib/video";
import { declareLesson } from "@/lib/actions/user";
import { Card, Empty, Pill } from "@/components/ui";
import { ActionButton } from "@/components/form";
import { Player } from "@/components/player";
export default async function Page({ params }: { params: Promise<{ slug: string; lesson: string }> }) {
  const u = await requireUser(), p = await params, c = await getCourse(u, p.slug); if (!c) notFound(); if (!c.enrolled_at) redirect(`/courses/${c.slug}`);
  const ls = await lessonsOf(u.id, c.id); if (!ls.length) redirect(`/courses/${c.slug}`); if (p.lesson === "start") redirect(`/learn/${c.slug}/${(ls.find((l) => !l.completed_at) ?? ls[0]).id}`);
  const i = ls.findIndex((l) => l.id === Number(p.lesson)); if (i < 0) redirect(`/learn/${c.slug}/start`); const l = ls[i], v = parseVideo(l.video_url), next = ls[i + 1];
  await q("insert into lesson_progress(user_id,lesson_id) values($1,$2) on conflict do nothing", [u.id, l.id]); await q("update enrollments set last_lesson_id=$3,last_viewed=now() where user_id=$1 and course_id=$2", [u.id, c.id, l.id]);
  const [s, x, res] = await Promise.all([getSettings(), one("select x.id,exists(select 1 from attempts a where a.exam_id=x.id and a.user_id=$2 and a.passed) passed from exams x where x.course_id=$1 and x.published", [c.id, u.id]), q("select * from resources where course_id=$1 and (unit_id is null or unit_id=$2) order by id", [c.id, u.unit_id])]);
  const dur = l.duration_sec ?? l.duration ?? 0, percent = dur ? Math.min(100, Math.round((l.watched / 5 / Math.ceil(dur / 5)) * 100)) : 0, all = ls.every((z) => z.completed_at);
  return <><nav aria-label="Breadcrumb" className="mb-3 text-sm text-soft"><Link href={`/courses/${c.slug}`} className="hover:text-ink">{c.title}</Link></nav><div className="grid gap-5 lg:grid-cols-[1fr_330px]"><div className="min-w-0">
    {v ? <Player key={l.id} lesson={l.id} video={v} title={l.title} start={l.completed_at ? 0 : l.position ?? 0} percent={percent} done={!!l.completed_at} threshold={s.watch_threshold} /> : <Empty title="No video yet">The Training Team has not added a video to this lesson.</Empty>}
    {(!v || v.kind === "frame") && <div className="mt-3">{l.completed_at ? <p className="flex items-center gap-2 font-semibold text-forest"><CheckCircle2 size={20} aria-hidden />Lesson completed</p> : <><ActionButton action={declareLesson.bind(null, l.id)} className="btn btn-go">Mark lesson as completed</ActionButton><p className="hint">This player cannot measure viewing, so your record will show that you confirmed it yourself.</p></>}</div>}
    <div className="mt-6 flex flex-wrap items-start justify-between gap-4"><div className="max-w-2xl">{l.is_demo && <Pill tone="amber">Demo lesson</Pill>}<h1 className="mt-1 text-2xl">{l.title}</h1><p className="mt-2 whitespace-pre-line text-soft">{l.description}</p></div>{next ? <Link className="btn btn-primary" href={`/learn/${c.slug}/${next.id}`}>Next lesson<ArrowRight size={18} aria-hidden /></Link> : x && all && !x.passed ? <Link className="btn btn-go" href={`/exam/${x.id}`}>Go to examination<ArrowRight size={18} aria-hidden /></Link> : <Link className="btn btn-line" href={`/courses/${c.slug}`}>Back to course</Link>}</div>
    {l.objectives.length > 0 && <Card title="In this lesson" className="mt-5"><ul className="list-disc space-y-1 pl-5">{l.objectives.map((o: string) => <li key={o}>{o}</li>)}</ul></Card>}</div>
    <aside className="grid content-start gap-5"><Card title="Lessons" text={`${ls.filter((z) => z.completed_at).length} of ${ls.length} completed`}><ol className="grid gap-1">{ls.map((z, k) => <li key={z.id}><Link href={`/learn/${c.slug}/${z.id}`} aria-current={z.id === l.id ? "true" : undefined} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 ${z.id === l.id ? "bg-ink text-white" : "hover:bg-mist"}`}>{z.completed_at ? <CheckCircle2 size={19} className={z.id === l.id ? "text-[#6fe0ac]" : "text-forest"} aria-label="Completed" /> : z.id === l.id ? <PlayCircle size={19} aria-hidden /> : <Circle size={19} className="text-soft" aria-hidden />}<span className="font-medium">{k + 1}. {z.title}</span></Link></li>)}</ol></Card>
      {res.length > 0 && <Card title="Materials"><ul>{res.map((r) => <li key={r.id}><a className="flex min-h-11 items-center gap-2.5 font-medium hover:text-blue" target="_blank" rel="noreferrer" href={r.file_id ? `/files/${r.file_id}` : r.url}><FileText size={18} aria-hidden />{r.title}</a></li>)}</ul></Card>}</aside></div></>;
}
