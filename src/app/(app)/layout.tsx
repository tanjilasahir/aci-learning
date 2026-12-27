import { requireUser, ROLE_NAMES } from "@/lib/auth";
import { one } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { Shell } from "@/components/shell";
export default async function Layout({ children }: { children: React.ReactNode }) { const u = await requireUser(), s = await getSettings(), n = (await one("select count(*)::int n from notifications where user_id=$1 and read_at is null", [u.id]))!.n; return <Shell user={{ name: u.name, staff_id: u.staff_id, role: u.role, roleName: ROLE_NAMES[u.role], unit: u.unit_name }} logo={s.main_logo || "/brand/aci.png"} unread={n}>{children}</Shell>; }
