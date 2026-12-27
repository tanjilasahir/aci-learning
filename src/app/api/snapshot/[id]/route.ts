import { getUser, isAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser(), s = u && isAdmin(u) ? await one("select data from snapshots where id=$1", [Number((await params).id) || 0]) : null;
  return s ? new Response(new Uint8Array(s.data), { headers: { "content-type": "image/jpeg", "cache-control": "private, no-store" } }) : new Response("Not found", { status: 404 });
}
