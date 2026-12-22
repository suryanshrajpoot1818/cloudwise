import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/lib/database/schema";

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith("postgres://") || url.startsWith("postgresql://")));
}

let cachedDb: ReturnType<typeof drizzle<typeof schema>> | null = null;
let cachedUrl: string | null = null;

export function getDb() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not configured. Add your Neon PostgreSQL connection string to .env.local or Vercel environment variables."
    );
  }

  if (cachedDb && cachedUrl === url) {
    return cachedDb;
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  cachedUrl = url;
  return cachedDb;
}

/**
 * Ensures the `scenarios` table exists when connected to a fresh Neon database
 * without requiring manual console work first. Safe & idempotent (`IF NOT EXISTS`).
 */
let tableReadyPromise: Promise<void> | null = null;

export async function ensureScenariosTable(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return;

  if (!tableReadyPromise) {
    const sql = neon(url);
    tableReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          workload JSONB NOT NULL,
          hourly_rps JSONB NOT NULL,
          recommendation JSONB NOT NULL,
          cost_comparison JSONB NOT NULL,
          elasticity JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `;
    })().catch((err) => {
      tableReadyPromise = null;
      throw err;
    });
  }

  await tableReadyPromise;
}
