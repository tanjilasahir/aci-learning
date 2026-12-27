import Link from "next/link";
import { Award, Bell, ClipboardCheck, GraduationCap, Megaphone } from "lucide-react";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dayTime } from "@/lib/format";
import { markRead } from "@/lib/actions/user";
import { Empty, Head } from "@/components/ui";
import { ActionButton } from "@/components/form";
export const metadata = { title: "Notifications" }; const I: Record<string, any> = { certificate: Award, result: ClipboardCheck, exam: ClipboardCheck, course: GraduationCap, news: Megaphone };
export default async function Page() { const u = await requireUser(), ns = await q("select * from notifications where user_id=$1 order by id desc limit 100", [u.id]); return <><Head title="Notifications">{ns.some((n) => !n.read_at) && <ActionButton action={markRead} className="btn btn-line">Mark all as read</ActionButton>}</Head>{ns.length ? <ul className="card divide-y divide-line">{ns.map((n) => { const X = I[n.kind] ?? Bell; return <li key={n.id}><Link href={n.href || "/notifications"} className={`flex items-start gap-4 px-4 py-3.5 hover:bg-mist ${n.read_at ? "" : "bg-mint/60"}`}><X size={21} className="mt-0.5 shrink-0 text-forest" aria-hidden /><span className="flex-1"><b className="block">{n.title}{!n.read_at && <span className="sr-only"> (unread)</span>}</b>{n.body && <span className="text-soft">{n.body}</span>}<span className="block text-sm text-soft">{dayTime(n.created_at)}</span></span></Link></li>; })}</ul> : <Empty title="No notifications">New courses, reminders and results will appear here.</Empty>}</>; }
