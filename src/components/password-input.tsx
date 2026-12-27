"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
export function PasswordInput() { const [show, set] = useState(false), I = show ? EyeOff : Eye; return <div className="relative"><input className="field pr-12!" id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required /><button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => set(!show)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-soft hover:text-ink"><I size={20} aria-hidden /></button></div>; }
