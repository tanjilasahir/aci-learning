import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { changePassword } from "@/lib/actions/user";
import { ActionForm } from "@/components/form";
import { PasswordFields } from "@/components/password-fields";
export const metadata = { title: "Choose a password" };
export default async function Page() { const u = await getUser(); if (!u) redirect("/login"); return <main className="grid min-h-dvh place-items-center p-4"><div className="card page w-full max-w-md p-6"><h1>Choose your password</h1><p className="mt-1.5 mb-5 text-soft">Welcome, {u.name}. Replace the temporary password with one only you know.</p><ActionForm action={changePassword} submit="Save and continue" full><PasswordFields /></ActionForm></div></main>; }
