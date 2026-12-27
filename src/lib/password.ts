import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
const kdf = (p: string, s: Buffer) => new Promise<Buffer>((ok, no) => scrypt(p.normalize("NFKC"), s, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(p: string) { const s = randomBytes(16); return `${s.toString("base64")}.${(await kdf(p, s)).toString("base64")}`; }
export async function checkPassword(p: string, h: string) {
  const [s, k] = h.split("."); const key = Buffer.from(k ?? "", "base64"), t = await kdf(p, Buffer.from(s, "base64"));
  return key.length === t.length && timingSafeEqual(key, t);
}
/** Readable temporary password, no look-alike characters. */
export const tempPassword = () => { const a = "abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRTUVWXY34679"; const c = (n: number) => Array.from({ length: n }, () => a[randomInt(a.length)]).join(""); return `${c(4)}-${c(4)}-${c(4)}`; };
