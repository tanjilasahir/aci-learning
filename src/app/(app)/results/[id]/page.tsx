import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, CircleX } from "lucide-react";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayTime } from "@/lib/format";
import { Card, Head, Stats } from "@/components/ui";
import { Review } from "@/components/review";
export const metadata = { title: "Examination result" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), id = Number((await params).id) || 0, a = await one("select a.*,x.title,x.pass_mark,x.review_policy,x.max_attempts,x.id exam,c.slug,c.title course,c.id cid,(select count(*)::int from attempts z where z.exam_id=x.id and z.user_id=a.user_id) used,exists(select 1 from attempts z where z.exam_id=x.id and z.user_id=a.user_id and z.passed) ever from attempts a join exams x on x.id=a.exam_id join courses c on c.id=x.course_id where a.id=$1 and a.user_id=$2", [id, u.id]); if (!a) notFound(); if (!a.submitted_at) redirect(`/exam/${a.exam}/sit/${id}`);
  const cert = await one("select code from certificates where user_id=$1 and course_id=$2 and revoked_at is null", [u.id, a.cid]), hide = a.review_policy === "none", show = a.review_policy === "always" || (a.review_policy === "after_pass" && a.passed); const qs = show ? await q("select * from questions where id=any($1::int[])", [a.paper.map((p: any) => p.q)]) : []; const sec = Math.round((+new Date(a.submitted_at) - +new Date(a.started_at)) / 1000);
  return <><Head title={a.passed ? "You passed" : "Not passed this time"} text={a.title} back={[`/courses/${a.slug}`, a.course]} />
    <section className={`mb-5 flex flex-wrap items-center gap-5 rounded-2xl p-6 ${a.passed ? "bg-mint" : "bg-rose"}`}>{a.passed ? <CheckCircle2 size={54} className="text-forest" aria-hidden /> : <CircleX size={54} className="text-red" aria-hidden />}<div className="flex-1"><p className="text-4xl font-bold" style={{ fontStretch: "112%" }}>{a.percent}%</p><p>You needed {a.pass_mark}%.{a.auto_submitted && " The paper was submitted automatically."}</p></div>{cert ? <a className="btn btn-primary" target="_blank" href={`/api/certificate/${cert.code}`}>Download certificate</a> : !a.ever && (!a.max_attempts || a.used < a.max_attempts) ? <Link className="btn btn-primary" href={`/exam/${a.exam}`}>Try again</Link> : null}</section>
    <Stats items={[["Marks", hide ? "–" : `${a.score} of ${a.total}`], ["Time taken", `${Math.floor(sec / 60)} min ${sec % 60} s`], ["Submitted", <span key="s" className="text-base">{dayTime(a.submitted_at)}</span>], ["Warnings recorded", a.violations]]} />
    <Card title="Answers" className="mt-5">{show ? <Review a={a} qs={qs} /> : <p className="text-soft">{a.review_policy === "after_pass" ? "You can see the answers after you pass." : "The Training Team does not show answers for this examination."}</p>}</Card></>;
}
