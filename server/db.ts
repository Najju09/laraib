/**
 * Database connection.
 *
 * Two modes:
 *   - Production: a real Postgres database via DATABASE_URL (postgres:// or postgresql://)
 *   - Preview / local dev: PGlite — embedded Postgres (WASM) with no external service.
 *     Triggered automatically when DATABASE_URL is unset OR when PREVIEW_MODE=true.
 *
 * PGlite stores data in ./.preview-data/pgdata so it persists across restarts.
 */

import * as schema from "@shared/schema";

export const isPreviewMode =
  process.env.PREVIEW_MODE === "true" ||
  !process.env.DATABASE_URL ||
  /^file:|^pglite:/.test(process.env.DATABASE_URL || "");

// We init synchronously but the actual driver setup is async.
// Importers that need the connection should await `dbReady` first
// (or just call queries — drizzle's first query will await internally
// because we re-export via a Proxy that forwards to the real instance).

let realDb: any = null;
let realPool: any = null;

export const dbReady: Promise<void> = (async () => {
  if (isPreviewMode) {
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const fs = await import("fs");
    const path = await import("path");

    const dataDir = path.resolve(process.cwd(), ".preview-data", "pgdata");
    fs.mkdirSync(dataDir, { recursive: true });

    console.log(`[db] preview mode — PGlite at ${dataDir}`);
    const client = new PGlite(dataDir);
    await client.waitReady;

    realDb = drizzle(client as any, { schema });
    realPool = {
      query: async () => ({ rows: [] }),
      end: async () => {},
    };
  } else {
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pgMod = await import("pg");
    const { Pool } = (pgMod as any).default || pgMod;
    console.log(`[db] connected to Postgres`);
    realPool = new Pool({ connectionString: process.env.DATABASE_URL });
    realDb = drizzle(realPool, { schema });
  }
})();

// Forwarding proxies. Methods called before dbReady resolves will throw a
// helpful error; the server entrypoint awaits dbReady before listening.
function makeProxy<T extends object>(getReal: () => any, name: string): T {
  return new Proxy({} as any, {
    get(_t, prop) {
      if (!getReal()) {
        throw new Error(
          `${name} accessed before initialization. Await dbReady in your server entrypoint first.`
        );
      }
      return getReal()[prop];
    },
  }) as T;
}

export const db: ReturnType<typeof import("drizzle-orm/node-postgres").drizzle> =
  makeProxy(() => realDb, "db");
export const pool: any = makeProxy(() => realPool, "pool");

