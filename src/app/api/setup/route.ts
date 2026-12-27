import { setupProblem } from "@/lib/db";
/** Lets the error page explain an unfinished setup. */
export async function GET() { const problem = await setupProblem(); if (problem) console.error("setup:", problem); return Response.json({ problem }, { headers: { "cache-control": "no-store" } }); }
