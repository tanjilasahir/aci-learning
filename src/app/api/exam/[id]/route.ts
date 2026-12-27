import { getUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { finish, logEvent, saveAnswer } from "@/lib/exam";
import { getSettings } from "@/lib/settings";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser(); if (!u) return Response.json({ error: "signed out" }, { status: 401 });
  const id = Number((await params).id), b = await req.json().catch(() => null); if (!b || !Number.isInteger(id)) return Response.json({ error: "bad request" }, { status: 400 });
  const own = await one("select a.submitted_at,x.camera from attempts a join exams x on x.id=a.exam_id where a.id=$1 and a.user_id=$2", [id, u.id]); if (!own) return Response.json({ error: "not found" }, { status: 404 });
  if (own.submitted_at) return Response.json({ closed: true });
  if (b.type === "answer") return Response.json({ ok: await saveAnswer(u, id, Number(b.question), b.picks) });
  if (b.type === "event") { const violations = await logEvent(u, id, String(b.kind), String(b.detail ?? "")); const closed = !!(await one("select submitted_at from attempts where id=$1", [id]))?.submitted_at; return Response.json({ violations, closed }); }
  if (b.type === "submit") { await finish(id, !!b.auto); return Response.json({ closed: true }); }
  if (b.type === "snapshot") {
    const s = await getSettings(); if (!s.snapshots || !s.camera_allowed || !own.camera) return Response.json({ ok: false });
    const m = String(b.image).match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]{100,200000})$/); if (!m) return Response.json({ ok: false }, { status: 400 });
    await q("insert into snapshots(attempt_id,data) select $1,$2 where (select count(*) from snapshots where attempt_id=$1)<300 and coalesce((select max(at) from snapshots where attempt_id=$1),'-infinity')<now()-interval '8 seconds'", [id, Buffer.from(m[1], "base64")]); return Response.json({ ok: true });
  }
  return Response.json({ error: "bad request" }, { status: 400 });
}
