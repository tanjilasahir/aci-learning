import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PersonRecord } from "@/components/person";
import { Head } from "@/components/ui";
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const u = await requireUser(["manager"]), p = await one("select id,name,staff_id,department,designation from users where id=$1 and manager_id=$2 and active", [Number((await params).id) || 0, u.id]); if (!p) notFound(); return <><Head title={p.name} text={`${p.staff_id} · ${p.department} · ${p.designation}`} back={["/team", "My team"]} /><PersonRecord id={p.id} /></>; }
