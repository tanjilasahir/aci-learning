import Link from "next/link";
import { BadgeCheck, CircleX } from "lucide-react";
import { one } from "@/lib/db";
import { day } from "@/lib/format";
export const metadata = { title: "Certificate check" };
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeURIComponent((await params).code).toUpperCase().slice(0, 40); const c = await one("select c.code,c.issued_at,c.revoked_at,u.name,u.is_demo,b.name unit,k.title from certificates c join users u on u.id=c.user_id left join business_units b on b.id=u.unit_id join courses k on k.id=c.course_id where c.code=$1", [code]); const ok = c && !c.revoked_at;
  return <main className="grid min-h-dvh place-items-center p-4"><div className="card page w-full max-w-md overflow-hidden"><div className={`flex items-center gap-3 p-6 ${ok ? "bg-mint text-forest" : "bg-rose text-red"}`}>{ok ? <BadgeCheck size={34} aria-hidden /> : <CircleX size={34} aria-hidden />}<h1 className="text-2xl">{ok ? "Valid certificate" : c ? "Certificate revoked" : "No such certificate"}</h1></div><div className="p-6">{c ? <dl className="grid gap-3">{[["Name", c.name], ["Course", c.title], ["Business unit", c.unit ?? "–"], ["Issued", day(c.issued_at)], ...(c.revoked_at ? [["Revoked", day(c.revoked_at)]] : []), ["Certificate ID", c.code]].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl> : <p>We have no record of <b>{code}</b>. Check the ID and try again.</p>}{c?.is_demo && <p className="mt-4 text-sm font-semibold text-amber">Demo data. This person is fictional.</p>}<Link href="/verify" className="btn btn-line mt-6">Check another</Link></div></div></main>;
}
