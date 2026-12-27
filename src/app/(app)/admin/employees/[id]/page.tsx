import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { isSuper, requireAdmin } from "@/lib/auth";
import { resetPassword, saveEmployee, setActive } from "@/lib/actions/admin";
import { Card, Demo, Head, Pill } from "@/components/ui";
import { ActionButton, ActionForm } from "@/components/form";
import { EmployeeFields } from "@/components/employee-fields";
import { PersonRecord } from "@/components/person";
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireAdmin(), id = Number((await params).id) || 0, e = await one("select u.*,m.staff_id mgr from users u left join users m on m.id=u.manager_id where u.id=$1", [id]); if (!e) notFound(); const units = await q("select id,name from business_units order by sort"), can = isSuper(u) || !["super_admin", "training_admin"].includes(e.role) || e.id === u.id;
  return <><Head title={e.name} text={e.staff_id} back={["/admin/employees", "Employees"]}>{e.active ? null : <Pill tone="red">Inactive</Pill>}<Demo on={e.is_demo} /></Head><PersonRecord id={id} />{can ? <div className="mt-5 grid gap-5 lg:grid-cols-[1.75fr_1fr]"><Card title="Employee record"><ActionForm action={saveEmployee.bind(null, id)}><EmployeeFields e={e} units={units as any} su={isSuper(u)} mgr={e.mgr} /></ActionForm></Card>{e.id !== u.id && <Card title="Account"><div className="grid justify-items-start gap-3"><ActionButton action={resetPassword.bind(null, id)} className="btn btn-line" confirm="They will be signed out and must use the new temporary password.">Reset password</ActionButton>{e.active ? <ActionButton action={setActive.bind(null, id, false)} className="btn btn-danger" confirm="They will not be able to sign in. Their learning records are kept.">Deactivate account</ActionButton> : <ActionButton action={setActive.bind(null, id, true)} className="btn btn-go">Reactivate account</ActionButton>}</div></Card>}</div> : <p className="mt-5 text-soft">Only a Super Admin can change this account.</p>}</>;
}
