import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { login } from "@/lib/actions/user";
import { ActionForm } from "@/components/form";
export const metadata = { title: "Sign in" };
export default async function Login() {
  if (await getUser()) redirect("/dashboard"); const s = await getSettings();
  return <main className="grid min-h-dvh bg-white lg:grid-cols-[1fr_1.1fr]"><div className="flex flex-col px-5 py-6 sm:px-12"><Link href="/" className="flex items-center gap-3 self-start text-lg font-bold" style={{ fontStretch: "112%" }}><img src={s.main_logo || "/brand/aci.png"} alt="ACI" className="size-12 object-contain" />Learning</Link>
    <div className="page m-auto w-full max-w-sm py-10"><h1>Sign in</h1><p className="mt-1.5 mb-6 text-soft">Use the Staff ID and password from the Training Team.</p>
      <ActionForm action={login} submit="Sign in" full><div><label className="label" htmlFor="staff_id">Staff ID</label><input className="field" id="staff_id" name="staff_id" autoComplete="username" autoCapitalize="characters" spellCheck={false} required autoFocus /></div><div><label className="label" htmlFor="password">Password</label><input className="field" id="password" name="password" type="password" autoComplete="current-password" required /></div></ActionForm>
      <p className="mt-5 text-sm text-soft">Forgotten your password? Ask the Training Team to reset it. Accounts are created by the Training Team only.</p>
      {process.env.DEMO_MODE === "1" && <div className="mt-6 rounded-xl bg-sand p-4 text-sm"><b className="text-amber">Demo mode</b><table className="mt-2 w-full"><tbody>{[["Employee", "DEMO-1001", "Demo-2027"], ["Manager", "DEMO-201", "Demo-2027"], ["Training Team", "DEMO-ADMIN", "Demo-2027"], ["Super Admin", "ADMIN", process.env.ADMIN_PASSWORD ? "your own" : "Admin-2027"]].map((r) => <tr key={r[0]}>{r.map((x, i) => <td key={i} className={i ? "py-0.5 font-mono" : "py-0.5"}>{x}</td>)}</tr>)}</tbody></table></div>}</div></div>
    <div className="relative hidden overflow-hidden lg:block"><img src="/media/office.jpg" alt="The ACI office" className="absolute inset-0 size-full object-cover" /></div></main>;
}
