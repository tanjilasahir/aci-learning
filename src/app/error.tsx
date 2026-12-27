"use client";
export default function Err({ reset }: { reset: () => void }) { return <main className="grid min-h-[70dvh] place-items-center p-6 text-center"><div><h1>This page did not load</h1><p className="mt-2 text-soft">The problem is on our side. Your saved work is safe.</p><button className="btn btn-primary mt-5" onClick={() => location.reload()}>Try again</button></div></main>; }
