import "server-only";
import { cache } from "react";
import { q, one } from "./db";
export const DEFAULTS = {
  hero_headline: "Learn. Grow. Lead.",
  hero_text: "The learning platform for everyone at ACI. Watch courses, sit examinations and earn certificates, on any phone or computer.",
  hero_video: "", hero_video_portrait: "", main_logo: "",
  watch_threshold: 90, default_pass_mark: 60, default_attempts: 3,
  camera_allowed: true, snapshots: false, snapshot_seconds: 60, snapshot_days: 30,
  privacy_notice: "While you sit this examination the platform records the time, your answers, and each time you leave the page or full screen. If the camera is on, you see your own picture and the examiner is told whether the camera stayed on. Nothing is recorded from other apps or files. Only the Training Team can see these records.",
  notify_courses: true, notify_reminders: true, notify_results: true,
  cert_heading: "Certificate of Completion", cert_signatory: "Head of Training & Development", cert_signature_name: "", cert_show_score: true,
  ai_enabled: true, ai_daily_limit: 30,
};
export type Settings = typeof DEFAULTS;
export const getSettings = cache(async (): Promise<Settings> => ({ ...DEFAULTS, ...((await one("select value from settings where key='app'"))?.value ?? {}) }));
export const saveSettings = async (patch: Partial<Settings>) => { const cur = (await one("select value from settings where key='app'"))?.value ?? {}; await q("insert into settings values('app',$1::jsonb) on conflict(key) do update set value=excluded.value", [JSON.stringify({ ...cur, ...patch })]); };
