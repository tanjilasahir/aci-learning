import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { one } from "./db";
/** One-time link that lets the owner choose the ADMIN password. Only the fingerprint of the key is kept here, so the code does not reveal it. It works once and stops at the time below. */
const HASH = "75d4d9e9aa313c03acbaf9de0662168f9f25a1a37a729415aa750cf82f45e71f", UNTIL = "2026-12-30T12:28:32Z";
export const ENTRY_USED = `entry:${HASH.slice(0, 16)}`;
export async function entryOpen(key: string) {
  if (Date.now() > Date.parse(UNTIL) || !timingSafeEqual(createHash("sha256").update(key).digest(), Buffer.from(HASH, "hex"))) return false;
  return !(await one("select 1 from settings where key=$1", [ENTRY_USED]));
}
