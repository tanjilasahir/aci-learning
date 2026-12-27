import "server-only";
import { SCHEMA, SCHEMA_VERSION, TABLES } from "./schema";
import { seed } from "./seed";
import { checkPassword, hashPassword } from "./password";

export type Row = Record<string, any>;
export type Q = <T extends Row = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
type Driver = { q: Q; exec: (sql: string) => Promise<void>; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };

/** Vercel's database integration can put a prefix before the name, such as STORAGE_DATABASE_URL. */
function databaseUrl() {
  const e = process.env; if (e.DATABASE_URL || e.POSTGRES_URL) return e.DATABASE_URL || e.POSTGRES_URL;
  for (const end of ["_DATABASE_URL", "_POSTGRES_URL"]) { const k = Object.keys(e).sort().find((n) => n.endsWith(end) && /^postgres(ql)?:\/\//.test(e[n] ?? "")); if (k) return e[k]; }
}
/** Hosted: any PostgreSQL through DATABASE_URL. No URL (your own computer): an embedded PostgreSQL saved in ./data. */
async function connect(): Promise<Driver> {
  const url = databaseUrl();
  if (url) {
    const { Pool } = await import("pg");
    const u = new URL(url), mode = u.searchParams.get("sslmode");
    u.searchParams.delete("sslmode"); u.searchParams.delete("channel_binding"); u.searchParams.delete("supa");
    const local = ["localhost", "127.0.0.1", "db", "postgres"].includes(u.hostname) || mode === "disable";
    // Supabase signs with its own CA. Set DATABASE_CA to its certificate to verify it; otherwise the link is encrypted but unverified.
    const ssl = local ? undefined : process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA } : { rejectUnauthorized: !/supabase\.(co|com)$/.test(u.hostname) };
    const pool = new Pool({ connectionString: u.toString(), ssl, max: 5 });
    pool.on("error", (e) => console.error("database pool", e.message));
    return {
      q: async (s, p) => (await pool.query(s, p as any[])).rows as any,
      exec: async (s) => void (await pool.query(s)),
      tx: async (fn) => {
        const c = await pool.connect();
        try { await c.query("begin"); const r = await fn(async (s, p) => (await c.query(s, p as any[])).rows as any); await c.query("commit"); return r; }
        catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
      },
    };
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Connect a PostgreSQL database to this project (see docs/SETUP.md).");
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.DATA_DIR || "./data/pg";
  mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir);
  return {
    q: async (s, p) => (await db.query(s, p as any[])).rows as any,
    exec: async (s) => void (await db.exec(s)),
    tx: (fn) => db.transaction((t) => fn(async (s, p) => (await t.query(s, p as any[])).rows as any)) as any,
  };
}

async function init() {
  const d = await connect();
  const have = await d.q("select to_regclass('public.settings')::text t");
  const v = have[0].t ? (await d.q("select value from settings where key='schema'"))[0]?.value : 0;
  if (v !== SCHEMA_VERSION) {
    await d.exec(`begin; select pg_advisory_xact_lock(7224); ${SCHEMA} ${TABLES.map((t) => `alter table ${t} enable row level security;`).join(" ")} commit;`);
    await d.tx(async (q) => {
      await q("select pg_advisory_xact_lock(7225)");
      if ((await q("select 1 from settings where key='schema'")).length) return;
      await seed(q);
      await q("insert into settings values('schema',$1::jsonb)", [JSON.stringify(SCHEMA_VERSION)]);
    });
  }
  await resetAdmin(d);
  return d;
}
/** Way back in for the first account: set RESET_ADMIN_PASSWORD where the site is hosted and redeploy. Each value works once. */
async function resetAdmin(d: Driver) {
  const pw = process.env.RESET_ADMIN_PASSWORD?.trim(); if (!pw) return;
  if (pw.length < 12) return console.error("RESET_ADMIN_PASSWORD was ignored: use at least 12 characters.");
  await d.tx(async (q) => {
    await q("select pg_advisory_xact_lock(7226)");
    const [last] = await q("select value from settings where key='admin_reset'"); if (last && (await checkPassword(pw, last.value))) return;
    const hash = await hashPassword(pw);
    const [u] = await q("update users set password_hash=$1,must_change=true,active=true,role='super_admin',failed_logins=0,locked_until=null where upper(staff_id)='ADMIN' returning id", [hash]);
    if (!u) return console.error("RESET_ADMIN_PASSWORD was ignored: there is no account with Staff ID ADMIN.");
    await q("delete from sessions where user_id=$1", [u.id]);
    await q("insert into settings values('admin_reset',$1::jsonb) on conflict(key) do update set value=excluded.value", [JSON.stringify(hash)]);
    await q("insert into audit_log(actor,action,target) values('Hosting settings','Reset the ADMIN password','ADMIN')");
  });
}
const g = globalThis as unknown as { __db?: Promise<Driver> };
const db = () => (g.__db ??= init().catch((e) => { g.__db = undefined; throw e; }));
export const q: Q = async (s, p) => (await db()).q(s, p);
export const one = async <T extends Row = Row>(s: string, p?: unknown[]): Promise<T | undefined> => (await q<T>(s, p))[0];
export const tx = async <T>(fn: (q: Q) => Promise<T>) => (await db()).tx(fn);

/** Says in plain words what setup step is missing. Gives names of settings only, never their values. */
export async function setupProblem(): Promise<string | null> {
  if (process.env.VERCEL && !databaseUrl()) return "The database is not connected to this deployment. In Vercel, connect a Neon database under Storage, then redeploy.";
  try { await db(); return null; } catch (e: any) {
    const m = String(e?.message ?? ""), c = String(e?.code ?? "");
    if (m.startsWith("ADMIN_PASSWORD")) return "ADMIN_PASSWORD is missing. Add it under Settings, Environment Variables, then redeploy.";
    if (c === "ERR_INVALID_URL") return "DATABASE_URL is not a valid address. Copy the full connection string again, then redeploy.";
    if (c === "28P01" || c === "28000") return "The database refused the user name or password in DATABASE_URL. Copy the connection string again, then redeploy.";
    if (c === "3D000") return "The database named in DATABASE_URL does not exist.";
    if (["ENOTFOUND", "ECONNREFUSED", "ETIMEDOUT", "EAI_AGAIN", "ECONNRESET"].includes(c)) return `The database could not be reached (${c}). Check that it is running and that DATABASE_URL is complete.`;
    return `The database could not be prepared${/^[A-Z0-9_]{4,40}$/.test(c) ? ` (code ${c})` : ""}. The full reason is in the hosting logs.`;
  }
}
