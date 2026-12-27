import "server-only";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { q, one, type Row } from "./db";
import { checkPassword, hashPassword } from "./password";

export type Role = "super_admin" | "training_admin" | "manager" | "employee";
export type User = { id: number; staff_id: string; name: string; email: string | null; role: Role; unit_id: string | null; unit_name: string | null; department: string; designation: string; manager_id: number | null; must_change: boolean; is_demo: boolean };
export class UserError extends Error {}
const COOKIE = "aci_session", DAYS = 7, sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const isAdmin = (u: { role: string }) => u.role === "super_admin" || u.role === "training_admin";
export const isSuper = (u: { role: string }) => u.role === "super_admin";
export const ROLE_NAMES: Record<Role, string> = { super_admin: "Super Admin", training_admin: "Training Team Admin", manager: "Manager", employee: "Employee" };

export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const u = await one<any>("select u.id,u.staff_id,u.name,u.email,u.role,u.unit_id,b.name unit_name,u.department,u.designation,u.manager_id,u.must_change,u.is_demo,u.last_seen from sessions s join users u on u.id=s.user_id left join business_units b on b.id=u.unit_id where s.token_hash=$1 and s.expires_at>now() and u.active", [sha(t)]);
  if (u && (!u.last_seen || Date.now() - +new Date(u.last_seen) > 300_000)) await q("update users set last_seen=now() where id=$1", [u.id]);
  return u ?? null;
});
/** Page guard. Sends visitors to sign in, and people with a temporary password to change it. */
export async function requireUser(roles?: Role[]): Promise<User> {
  const u = await getUser(); if (!u) redirect("/login"); if (u.must_change) redirect("/change-password");
  if (roles && !roles.includes(u.role)) notFound(); return u;
}
export const requireAdmin = () => requireUser(["super_admin", "training_admin"]);

let dummy: Promise<string> | undefined;
export async function signIn(staffId: string, password: string) {
  const u = await one<Row>("select id,password_hash,active,failed_logins,locked_until,must_change from users where upper(staff_id)=upper($1)", [staffId.trim()]);
  if (u?.locked_until && new Date(u.locked_until) > new Date()) throw new UserError("Too many wrong passwords. Wait 15 minutes, or ask the Training Team to reset it.");
  const ok = await checkPassword(password, u?.password_hash ?? (await (dummy ??= hashPassword("x"))));
  if (!u || !ok || !u.active) {
    if (u) await q("update users set failed_logins=case when failed_logins>=7 then 0 else failed_logins+1 end, locked_until=case when failed_logins>=7 then now()+interval '15 minutes' end where id=$1", [u.id]);
    throw new UserError("That Staff ID and password do not match. Check both and try again.");
  }
  await q("update users set failed_logins=0,locked_until=null where id=$1", [u.id]);
  await startSession(u.id); return u;
}
export async function startSession(id: number) {
  const t = randomBytes(32).toString("base64url");
  await q("delete from sessions where expires_at<now()");
  await q("insert into sessions(token_hash,user_id,expires_at) values($1,$2,now()+make_interval(days=>$3))", [sha(t), id, DAYS]);
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", maxAge: DAYS * 86400 });
}
export async function signOut() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await q("delete from sessions where token_hash=$1", [sha(t)]); c.delete(COOKIE); }
export const audit = (u: User, action: string, target = "") => q("insert into audit_log(actor_id,actor,action,target) values($1,$2,$3,$4)", [u.id, `${u.name} · ${u.staff_id}`, action, target.slice(0, 300)]);
