/**
 * Auto-creates the database schema for preview/local mode by running
 * the drizzle-kit-generated SQL migration files.
 *
 * In production you should run `npm run db:push` (drizzle-kit) against
 * a live Postgres database. In preview mode (PGlite) we run the
 * baseline migration on startup if it hasn't run yet.
 */

import { db, isPreviewMode } from "./db";
import { sql } from "drizzle-orm";
import { readFileSync, readdirSync, existsSync } from "fs";
import { join, resolve } from "path";

const MIGRATIONS_DIR = resolve(process.cwd(), "migrations");

export async function ensureSchema(): Promise<void> {
  if (!isPreviewMode) return;

  if (!existsSync(MIGRATIONS_DIR)) {
    console.warn(`[db] migrations dir not found at ${MIGRATIONS_DIR}; skipping schema setup`);
    return;
  }

  // pgcrypto for gen_random_uuid()
  try {
    await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);
  } catch {
    // Some embedded Postgres builds bundle this without needing CREATE EXTENSION.
  }

  // Track applied migrations in a tiny meta table.
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "_preview_migrations" (
      "name" text PRIMARY KEY,
      "applied_at" timestamp DEFAULT now()
    );
  `);

  const sqlFiles = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  for (const file of sqlFiles) {
    const result: any = await db.execute(
      sql`SELECT 1 FROM "_preview_migrations" WHERE "name" = ${file} LIMIT 1`
    );
    const rows = result?.rows || result || [];
    if (rows.length > 0) continue;

    console.log(`[db] applying migration: ${file}`);
    const content = readFileSync(join(MIGRATIONS_DIR, file), "utf8");

    // drizzle-kit separates statements with `--> statement-breakpoint`
    const statements = content
      .split(/-->\s*statement-breakpoint/g)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      try {
        await db.execute(sql.raw(stmt));
      } catch (err: any) {
        // Tolerate "already exists" errors so re-runs are idempotent.
        if (
          /already exists/i.test(err?.message || "") ||
          /duplicate/i.test(err?.message || "")
        ) {
          continue;
        }
        console.error(`[db] error in migration ${file}:`, err.message);
        throw err;
      }
    }

    await db.execute(
      sql`INSERT INTO "_preview_migrations" ("name") VALUES (${file})`
    );
  }

  console.log(`[db] schema ready`);
}
