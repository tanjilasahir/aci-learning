import { getUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { canSee, recordWatch } from "@/lib/learning";
export async function POST(req: Request) {
  const u = await getUser(); if (!u) return Response.json({ error: "signed out" }, { status: 401 });
  const b = await req.json().catch(() => null); if (!b || !Number.isInteger(b.lesson) || !Array.isArray(b.blocks) || b.blocks.length > 5000 || !Number.isFinite(b.duration)) return Response.json({ error: "bad request" }, { status: 400 });
  const l = await one("select course_id from lessons where id=$1", [b.lesson]); if (!l || !(await canSee(u, l.course_id))) return Response.json({ error: "not found" }, { status: 404 });
  await q("update enrollments set last_lesson_id=$3,last_viewed=now() where user_id=$1 and course_id=$2", [u.id, l.course_id, b.lesson]);
  return Response.json(await recordWatch(u, b.lesson, { blocks: b.blocks, position: Number(b.position) || 0, duration: b.duration }));
}
