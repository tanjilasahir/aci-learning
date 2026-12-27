"use server";
import { redirect } from "next/navigation";
import { tx } from "../db";
import { startSession } from "../auth";
import { ENTRY_USED, entryOpen } from "../entry";
import { hashPassword } from "../password";
import type { State } from "./run";
export async function enter(key: string, _: State, f: FormData): Promise<State> {
  const closed = { error: "এই লিঙ্কটি আর কাজ করে না। This link no longer works." };
  if (typeof key !== "string" || !(await entryOpen(key))) return closed;
  const a = String(f.get("next") ?? "").slice(0, 200);
  if (a.length < 8 || !/[a-z]/i.test(a) || !/\d/.test(a)) return { error: "কমপক্ষে ৮টি অক্ষর দিন, ইংরেজি অক্ষর ও সংখ্যা মিলিয়ে। Use at least 8 characters, with letters and a number." };
  if (a.toLowerCase().includes("admin")) return { error: "পাসওয়ার্ডে admin শব্দটি রাখবেন না। Do not use the word admin." };
  if (a !== f.get("again")) return { error: "দুইটি পাসওয়ার্ড মেলেনি। The two passwords do not match." };
  const hash = await hashPassword(a);
  const id = await tx(async (q) => {
    if (!(await q("insert into settings values($1,'true'::jsonb) on conflict do nothing returning key", [ENTRY_USED])).length) return null;
    const [u] = await q("update users set password_hash=$1,must_change=false,active=true,role='super_admin',failed_logins=0,locked_until=null where upper(staff_id)='ADMIN' returning id", [hash]); if (!u) throw new Error("no ADMIN account");
    await q("delete from sessions where user_id=$1", [u.id]); await q("insert into audit_log(actor_id,actor,action,target) values($1,'One-time entry link','Set the ADMIN password','ADMIN')", [u.id]); return u.id as number;
  });
  if (!id) return closed; await startSession(id); redirect("/admin");
}
