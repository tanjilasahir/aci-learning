import Anthropic from "@anthropic-ai/sdk";
import { getUser } from "@/lib/auth";
import { one, q } from "@/lib/db";
import { getCourse } from "@/lib/learning";
import { getSettings } from "@/lib/settings";
export const maxDuration = 120;
const say = (error: string, status = 400) => Response.json({ error }, { status });
export async function POST(req: Request) {
  const u = await getUser(); if (!u) return say("Sign in again.", 401);
  const s = await getSettings(); if (!process.env.ANTHROPIC_API_KEY || !s.ai_enabled) return say("The learning assistant is not switched on.", 503);
  const b = await req.json().catch(() => null); if (!b || typeof b.slug !== "string" || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 20) return say("Ask a question to begin.");
  const messages: Anthropic.MessageParam[] = b.messages.map((m: any) => ({ role: m.role === "assistant" ? "assistant" : "user", content: String(m.text ?? "").slice(0, 4000) || "…" }));
  if (messages[0].role !== "user" || messages.at(-1)!.role !== "user") return say("Ask a question to begin.");
  const c = await getCourse(u, b.slug); if (!c) return say("This course is not open to you.", 404);
  if (await one("select 1 from attempts where user_id=$1 and submitted_at is null and expires_at>now()", [u.id])) return say("The assistant is paused while you have an examination open.", 403);
  const used = await one("insert into ai_usage(user_id,n) values($1,1) on conflict(user_id,day) do update set n=ai_usage.n+1 returning n", [u.id]); if (used!.n > s.ai_daily_limit) return say("You have reached today's limit for the assistant. It resets tomorrow.", 429);
  // Only approved material is sent. Examination questions and answers never are.
  const notes = (await one("select approved_notes n from courses where id=$1", [c.id]))!.n; const ls = await q("select title,description,objectives from lessons where course_id=$1 order by sort,id", [c.id]);
  const material = [`Course: ${c.title}`, c.description, c.objectives.length ? `Objectives: ${c.objectives.join("; ")}` : "", ...ls.map((l) => `Lesson: ${l.title}. ${l.description} ${l.objectives.join("; ")}`), notes ? `Approved notes:\n${notes}` : ""].filter(Boolean).join("\n\n");
  try {
    const r = await new Anthropic().beta.messages.create({
      model: "claude-opus-5-6", max_tokens: 8000, output_config: { effort: "low" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", cache_control: { type: "ephemeral" },
      system: `You are the learning assistant for one ACI employee course. Explain concepts, summarise the material and write practice questions, using the approved course material below. When the material does not cover something, say so, then give a short general explanation labelled "General knowledge". Never claim to know what is in the examination. Politely decline requests unrelated to learning this subject. Reply in the language the learner writes in. Keep answers short and in plain text without markdown symbols.\n\n<course_material>\n${material}\n</course_material>`,
      messages,
    });
    if (r.stop_reason === "refusal") return say("The assistant cannot help with that. Try a question about the course.");
    return Response.json({ text: r.content.flatMap((x) => (x.type === "text" ? [x.text] : [])).join("") });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return say("The assistant's key is not valid. Tell the Training Team.", 502);
    if (e instanceof Anthropic.RateLimitError) return say("The assistant is busy. Try again in a minute.", 503);
    console.error("assistant", e instanceof Error ? e.message : e); return say("The assistant could not answer. Try again.", 502);
  }
}
