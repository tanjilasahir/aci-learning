import "server-only";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser, UserError, type Role, type User } from "../auth";
export type State = { ok?: string; error?: string; download?: { name: string; text: string }; go?: string } | null;
/** Every change goes through here: role check on the server, plain-language errors, fresh pages afterwards. */
export async function run(roles: Role[] | "any", fn: (u: User) => Promise<State | string | void>): Promise<State> {
  let go: string | undefined;
  try {
    const u = await getUser(); if (!u || u.must_change) return { error: "Your session has ended. Sign in again." };
    if (roles !== "any" && !roles.includes(u.role)) return { error: "Your account is not allowed to do that." };
    const r = await fn(u); revalidatePath("/", "layout"); if (typeof r === "string") return { ok: r }; if (!r?.go) return r ?? { ok: "Saved." }; go = r.go;
  } catch (e: any) {
    if (e instanceof UserError) return { error: e.message };
    if (e?.code === "23505") return { error: "That already exists. Use a different value." };
    console.error(e); return { error: "Something went wrong on our side. Nothing was saved. Try again." };
  }
  redirect(go);
}
export const ADMINS: Role[] = ["super_admin", "training_admin"], SUPER: Role[] = ["super_admin"];
export const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);
export const need = (f: FormData, k: string, label: string, max = 500) => { const v = str(f, k, max); if (!v) throw new UserError(`${label} is required.`); return v; };
export const int = (f: FormData, k: string, min: number, max: number, label = k) => { const v = str(f, k); if (!v) return null; const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new UserError(`${label} must be a whole number from ${min} to ${max}.`); return n; };
export const on = (f: FormData, k: string) => f.get(k) === "on";
