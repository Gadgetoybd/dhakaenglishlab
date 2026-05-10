#!/usr/bin/env node
/**
 * Inserts demo reading test data (supabase/seed-reading-demo.sql).
 * Uses same auth as db:apply: DATABASE_URL, SUPABASE_DB_URL, or SUPABASE_DB_PASSWORD + SUPABASE_URL.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function loadEnv() {
  try {
    const raw = await readFile(path.join(__dirname, "..", ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    /* no .env.local */
  }
}

function deriveProjectRef() {
  if (process.env.SUPABASE_PROJECT_REF) return process.env.SUPABASE_PROJECT_REF.trim();
  const url = process.env.SUPABASE_URL || "";
  const match = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i);
  return match ? match[1] : null;
}

function resolveDatabaseUrl() {
  const direct = (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL)?.trim();
  if (direct) return direct;
  const password = process.env.SUPABASE_DB_PASSWORD?.trim();
  const ref = deriveProjectRef();
  if (password && ref) {
    return `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`;
  }
  return null;
}

async function main() {
  await loadEnv();
  const databaseUrl = resolveDatabaseUrl();
  if (!databaseUrl) {
    console.error("Missing DATABASE_URL / SUPABASE_DB_URL / SUPABASE_DB_PASSWORD. Same as npm run db:apply.");
    process.exit(1);
  }
  const sqlPath = path.join(__dirname, "..", "supabase", "seed-reading-demo.sql");
  const sql = await readFile(sqlPath, "utf8");
  const { Client } = await import("pg");
  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    await client.query(sql);
    console.log("✅  Reading demo seed applied.\n");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
