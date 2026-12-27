import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { one } from "./db";
import { ENTRY_HASH, entryActive } from "./entry-key";
/** One-time link that lets the owner choose the ADMIN password. Only the fingerprint of the key is kept, so the code does not reveal it. It works once and stops at the time in entry-key.ts. */
export const ENTRY_USED = `entry:${ENTRY_HASH.slice(0, 16)}`;
export async function entryOpen(key: string) {
  if (!entryActive() || !timingSafeEqual(createHash("sha256").update(key).digest(), Buffer.from(ENTRY_HASH, "hex"))) return false;
  return !(await one("select 1 from settings where key=$1", [ENTRY_USED]));
}
