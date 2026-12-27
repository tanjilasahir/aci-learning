import { runReminders } from "@/lib/learning";
import { closeExpired } from "@/lib/exam";
/** Called once a day by the host's scheduler with "Authorization: Bearer CRON_SECRET". */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Not allowed", { status: 401 });
  await closeExpired(); return Response.json({ sent: await runReminders() });
}
