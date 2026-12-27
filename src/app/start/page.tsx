import Link from "next/link";
import { entryOpen } from "@/lib/entry";
import { enter } from "@/lib/actions/entry";
import { ActionForm } from "@/components/form";
import { PasswordInput } from "@/components/password-input";
export const metadata = { title: "Enter", referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams, ok = typeof key === "string" && (await entryOpen(key));
  return <main className="grid min-h-dvh place-items-center bg-white p-5"><div className="w-full max-w-sm"><img src="/brand/aci.png" alt="ACI" className="mb-5 size-16 object-contain" />{ok ? <><h1>স্বাগতম</h1><p className="mt-2 mb-6 text-soft">নিজের একটা পাসওয়ার্ড দিন, তারপর সরাসরি ঢুকে যাবেন। Choose your password to go straight in.</p><ActionForm action={enter.bind(null, key)} submit="ঢুকুন (Enter)" full><input type="hidden" name="username" autoComplete="username" value="ADMIN" /><div><label className="label" htmlFor="next">নতুন পাসওয়ার্ড (New password)</label><PasswordInput name="next" autoComplete="new-password" /><p className="mt-1.5 text-sm text-soft">কমপক্ষে ৮টি অক্ষর, ইংরেজি অক্ষর ও সংখ্যা মিলিয়ে</p></div><div><label className="label" htmlFor="again">আবার লিখুন (Type it again)</label><PasswordInput name="again" autoComplete="new-password" /></div></ActionForm><p className="mt-5 text-sm text-soft">পরের বার ঢুকতে Staff ID লিখবেন <b className="text-ink">ADMIN</b>, সাথে এই পাসওয়ার্ড।</p></> : <><h1>লিঙ্কটি আর কাজ করে না</h1><p className="mt-2 mb-5 text-soft">এটি একবারই ব্যবহার করা যায়। This link has been used or has expired.</p><Link className="btn btn-primary" href="/login">Sign in</Link></>}</div></main>;
}
