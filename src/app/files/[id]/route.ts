import { q, one } from "@/lib/db";
import { getUser, isAdmin } from "@/lib/auth";
import { canSee } from "@/lib/learning";
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const no = () => new Response("Not found", { status: 404 }); if (!/^[0-9a-f-]{36}$/.test(id)) return no();
  const f = await one("select id,name,mime,size,visibility from files where id=$1", [id]); if (!f) return no();
  if (f.visibility !== "public") {
    const u = await getUser(); if (!u) return no();
    if (!isAdmin(u)) {
      const uses = await q("select 'r' k,course_id,unit_id from resources where file_id=$1 union all select 'c',id,null from courses where thumbnail=$1 union all select 'l',course_id,null from lessons where video_url='/files/'||$1::text", [id]);
      let ok = false; for (const x of uses) if ((!x.unit_id || x.unit_id === u.unit_id) && (!x.course_id || (await canSee(u, x.course_id)))) { ok = true; break; } if (!ok) return no();
    }
  }
  const h: Record<string, string> = { "content-type": f.mime, "x-content-type-options": "nosniff", "accept-ranges": "bytes", "cache-control": `${f.visibility === "public" ? "public" : "private"}, max-age=86400`, "content-disposition": `${/^(image|video)\/|pdf$/.test(f.mime) ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}` };
  // Phones ask for video in ranges.
  const m = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) { const a = m[1] ? +m[1] : Math.max(0, f.size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], f.size - 1) : f.size - 1; if (a > b) return new Response(null, { status: 416, headers: { "content-range": `bytes */${f.size}` } });
    const d = await one("select substring(data from $2 for $3) d from files where id=$1", [id, a + 1, b - a + 1]); return new Response(new Uint8Array(d!.d), { status: 206, headers: { ...h, "content-range": `bytes ${a}-${b}/${f.size}`, "content-length": String(b - a + 1) } }); }
  const d = await one("select data d from files where id=$1", [id]); return new Response(new Uint8Array(d!.d), { headers: { ...h, "content-length": String(f.size) } });
}
