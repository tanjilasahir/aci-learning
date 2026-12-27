import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { attemptPaper } from "@/lib/exam";
import { getSettings } from "@/lib/settings";
import { ExamRoom } from "@/components/exam-room";
export const metadata = { title: "Examination in progress" };
export default async function Page({ params }: { params: Promise<{ attempt: string }> }) { const u = await requireUser(), id = Number((await params).attempt); if (!Number.isInteger(id)) notFound(); const p = await attemptPaper(u, id); if (!p) notFound(); if (p.done) redirect(`/results/${id}`); const s = await getSettings(); return <ExamRoom p={p} snapshot={s.snapshots ? s.snapshot_seconds : 0} />; }
