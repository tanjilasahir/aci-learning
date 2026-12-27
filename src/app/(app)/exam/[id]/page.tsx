import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { examFor } from "@/lib/exam";
import { getSettings } from "@/lib/settings";
import { askAlternative, beginExam } from "@/lib/actions/user";
import { dayTime, mins } from "@/lib/format";
import { Card, Empty, Head, Pill, Stats } from "@/components/ui";
import { ExamGate } from "@/components/exam-gate";
export const metadata = { title: "Examination" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), id = Number((await params).id); if (!Number.isInteger(id)) notFound(); const e = await examFor(u, id); if (!e) notFound(); const s = await getSettings(), { x } = e;
  const rules = [`You have ${mins(x.duration_min)} once you start. The clock does not stop if you close the page.`, `There are ${e.count} questions. You need ${x.pass_mark}% to pass.`, "Your answers are saved as you go. When the time ends, the paper is submitted for you.", "Stay on this page and in full screen. Leaving is recorded and shown to the Training Team.", ...(x.max_violations ? [`After ${x.max_violations} warnings the paper is submitted automatically.`] : []), ...(e.camera ? ["Keep your camera on until you submit."] : [])];
  return <><Head title={x.title} text={x.instructions} back={[`/courses/${x.slug}`, x.course]}>{x.is_demo && <Pill tone="amber">Demo data</Pill>}</Head><div className="mb-5"><Stats items={[["Questions", e.count], ["Time", mins(x.duration_min)], ["Pass mark", `${x.pass_mark}%`], ["Attempts used", x.max_attempts ? `${e.used} of ${x.max_attempts}` : e.used]]} /></div>
    {e.open ? <Empty title="You have an examination in progress"><Link className="btn btn-go mt-3" href={`/exam/${id}/sit/${e.open.id}`}>Return to it now</Link></Empty> : e.block ? <Empty title={e.block}><Link className="link" href={`/courses/${x.slug}`}>Back to the course</Link></Empty> : <ExamGate begin={beginExam.bind(null, id)} alt={askAlternative.bind(null, id)} altStatus={e.alt} camera={e.camera} snapshots={e.snapshots ? s.snapshot_seconds : 0} notice={s.privacy_notice} rules={rules} />}
    {e.history.some((h) => h.submitted_at) && <Card title="Your attempts" className="mt-5"><ul className="divide-y divide-line">{e.history.filter((h) => h.submitted_at).map((h) => <li key={h.id}><Link href={`/results/${h.id}`} className="flex min-h-12 items-center justify-between gap-3 hover:text-blue"><span>{dayTime(h.submitted_at)}</span><b className={h.passed ? "text-forest" : "text-red"}>{h.percent}% {h.passed ? "Pass" : "Fail"}</b></Link></li>)}</ul></Card>}</>;
}
