import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Head, Pill, UnitLogo } from "@/components/ui";
export const metadata = { title: "Business units" };
export default async function Page() { const u = await requireUser(), us = await q("select b.*,(select count(*)::int from course_units m join courses c on c.id=m.course_id and c.published where m.unit_id=b.id) courses from business_units b order by sort"); return <><Head title="Business units" text="Each business unit has its own learning page." /><div className="grid gap-4 md:grid-cols-2">{us.map((b) => <Link key={b.id} href={`/units/${b.id}`} className="card lift flex flex-col p-6"><div className="flex items-start justify-between gap-3"><UnitLogo u={b as any} h={48} />{b.id === u.unit_id && <Pill tone="green">Your unit</Pill>}</div><p className="mt-4 mb-3 text-soft">{b.focus}</p><p className="mt-auto font-semibold">{b.courses} courses</p></Link>)}</div></>; }
