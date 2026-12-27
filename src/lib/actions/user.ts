"use server";
import { redirect } from "next/navigation";
import { q, one } from "../db";
import { getUser, signIn, signOut, startSession, UserError } from "../auth";
import { checkPassword, hashPassword } from "../password";
import { canSee, completeLesson, enroll } from "../learning";
import { examFor, startAttempt } from "../exam";
import { parseVideo } from "../video";
import { run, str, need, on, type State } from "./run";

export async function login(_: State, f: FormData): Promise<State> {
  let u; try { u = await signIn(need(f, "staff_id", "Staff ID"), String(f.get("password") ?? "").slice(0, 200)); } catch (e) { if (e instanceof UserError) return { error: e.message }; console.error(e); return { error: "Sign-in is not working right now. Try again in a minute." }; }
  redirect(u.must_change ? "/change-password" : "/dashboard");
}
export async function logout() { await signOut(); redirect("/login"); }
export async function changePassword(_: State, f: FormData): Promise<State> {
  const u = await getUser(); if (!u) redirect("/login");
  const cur = String(f.get("current") ?? ""), a = String(f.get("next") ?? "").slice(0, 200);
  const h = (await one("select password_hash from users where id=$1", [u.id]))!.password_hash;
  if (!(await checkPassword(cur, h))) return { error: "Your current password is not correct." };
  if (a.length < 8 || !/[a-z]/i.test(a) || !/\d/.test(a)) return { error: "Use at least 8 characters, with letters and at least one number." };
  if (a === cur) return { error: "Choose a password you have not used before." }; if (a !== f.get("again")) return { error: "The two new passwords do not match." };
  if (a.toLowerCase().includes(u.staff_id.toLowerCase())) return { error: "Do not use your Staff ID in the password." };
  await q("update users set password_hash=$2,must_change=false where id=$1", [u.id, await hashPassword(a)]);
  await q("delete from sessions where user_id=$1", [u.id]); await startSession(u.id);
  if (u.must_change) redirect("/dashboard"); return { ok: "Password changed. Other devices have been signed out." };
}
export const enrollAction = async (id: number, _: State): Promise<State> => run("any", async (u) => { if (!(await canSee(u, id))) throw new UserError("This course is not open to you."); await enroll(u.id, id); return "You are enrolled."; });
/** Only for videos whose player cannot report progress. YouTube and uploaded videos are measured instead. */
export const declareLesson = async (id: number, _: State): Promise<State> => run("any", async (u) => {
  const l = await one("select course_id,video_url from lessons where id=$1", [id]); if (!l || !(await canSee(u, l.course_id))) throw new UserError("Lesson not found.");
  const v = parseVideo(l.video_url); if (v && v.kind !== "frame") throw new UserError("This lesson completes when you have watched it.");
  await q("insert into lesson_progress(user_id,lesson_id) values($1,$2) on conflict do nothing", [u.id, id]); await completeLesson(u.id, id, l.course_id, true); return "Lesson marked as completed.";
});
export const beginExam = async (id: number, _: State, f: FormData): Promise<State> => run("any", async (u) => ({ go: `/exam/${id}/sit/${await startAttempt(u, id, on(f, "consent"), f.get("camera") === "yes")}` }));
export const askAlternative = async (id: number, _: State, f: FormData): Promise<State> => run("any", async (u) => {
  if (!(await examFor(u, id))) throw new UserError("This examination is not available to you.");
  await q("insert into alternatives(exam_id,user_id,reason) values($1,$2,$3) on conflict(exam_id,user_id) do update set reason=excluded.reason,status='pending'", [id, u.id, need(f, "reason", "A reason")]); return "Request sent to the Training Team.";
});
export const markRead = async (_: State): Promise<State> => run("any", async (u) => { await q("update notifications set read_at=now() where user_id=$1 and read_at is null", [u.id]); return "All marked as read."; });
export const updateProfile = async (_: State, f: FormData): Promise<State> => run("any", async (u) => { const e = str(f, "email", 200); if (e && !/^\S+@\S+\.\S+$/.test(e)) throw new UserError("That email address does not look right."); await q("update users set email=$2 where id=$1", [u.id, e || null]); });
