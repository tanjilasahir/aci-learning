import { getUser, isAdmin } from "@/lib/auth";
import { one } from "@/lib/db";
import { certificatePdf } from "@/lib/pdf";
import { getSettings } from "@/lib/settings";
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const u = await getUser(), { code } = await params;
  const c = u && (await one("select c.*,p.name,p.staff_id,b.name unit,k.title course from certificates c join users p on p.id=c.user_id left join business_units b on b.id=p.unit_id join courses k on k.id=c.course_id where c.code=$1", [code]));
  if (!u || !c || (c.user_id !== u.id && !isAdmin(u))) return new Response("Not found", { status: 404 });
  const origin = process.env.APP_URL?.replace(/\/$/, "") || `${req.headers.get("x-forwarded-proto") ?? "http"}://${req.headers.get("x-forwarded-host") ?? req.headers.get("host")}`;
  return new Response(new Uint8Array(await certificatePdf(c, await getSettings(), origin)), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${c.code}.pdf"`, "cache-control": "private, no-store" } });
}
