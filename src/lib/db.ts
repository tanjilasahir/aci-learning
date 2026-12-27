import "server-only";
import { SCHEMA, SCHEMA_VERSION, TABLES } from "./schema";
import { seed } from "./seed";

export type Row = Record<string, any>;
export type Q = <T extends Row = Row>(sql: string, params?: unknown[]) => Promise<T[]>;
type Driver = { q: Q; exec: (sql: string) => Promise<void>; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };

/** Hosted: any PostgreSQL through DATABASE_URL. No URL (your own computer): an embedded PostgreSQL saved in ./data. */
async function connect(): Promise<Driver> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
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
  return d;
}
const g = globalThis as unknown as { __db?: Promise<Driver> };
const db = () => (g.__db ??= init().catch((e) => { g.__db = undefined; throw e; }));
export const q: Q = async (s, p) => (await db()).q(s, p);
export const one = async <T extends Row = Row>(s: string, p?: unknown[]): Promise<T | undefined> => (await q<T>(s, p))[0];
export const tx = async <T>(fn: (q: Q) => Promise<T>) => (await db()).tx(fn);
