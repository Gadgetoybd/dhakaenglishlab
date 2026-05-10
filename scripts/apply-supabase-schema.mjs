#!/usr/bin/env node
/**
 * One-shot migration runner for Supabase using the Management API.
 *
 * Two ways to authenticate:
 *
 *   1) Personal Access Token (PAT) — recommended, doesn't need DB password.
 *      Get it from: https://supabase.com/dashboard/account/tokens
 *      Then run:
 *        SUPABASE_ACCESS_TOKEN=sbp_xxx SUPABASE_PROJECT_REF=xxxx npm run db:apply
 *      (PROJECT_REF is auto-derived from SUPABASE_URL in .env.local if absent.)
 *
 *   2) Direct Postgres URL via DATABASE_URL — uses `pg` driver instead.
 *
 * The script applies `supabase/apply-on-dashboard.sql` idempotently.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
    /* no .env.local — fine */
  }
}

function deriveProjectRef() {
  if (process.env.SUPABASE_PROJECT_REF) return process.env.SUPABASE_PROJECT_REF.trim();
  const url = process.env.SUPABASE_URL || "";
  const match = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i);
  return match ? match[1] : null;
}

/** Postgres URL from Dashboard → Settings → Database → Database password. */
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

async function applyViaManagementApi(token, projectRef, sql) {
  console.log(`▶  Using Supabase Management API for project ${projectRef}`);
  const res = await fetch(
    `https://api.supabase.com/v1/projects/${projectRef}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: sql }),
    }
  );
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(`Management API HTTP ${res.status}: ${text}`);
    err.status = res.status;
    throw err;
  }
  console.log(`\n✅  Migration applied successfully.\n`);
  if (text && text !== "[]" && text !== "null") {
    console.log("Server response:", text);
  }
}

async function applyViaPg(databaseUrl, sql) {
  const { Client } = await import("pg");
  console.log(`▶  Connecting to Supabase Postgres directly...`);
  const client = new Client({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    await client.query(sql);
    console.log(`\n✅  Migration applied successfully.\n`);
  } finally {
    await client.end();
  }
}

async function main() {
  await loadEnv();

  const sqlPath = path.join(__dirname, "..", "supabase", "apply-on-dashboard.sql");
  const sql = await readFile(sqlPath, "utf8");

  const accessToken = (process.env.SUPABASE_ACCESS_TOKEN || "").trim();
  const projectRef = deriveProjectRef();
  const databaseUrl = resolveDatabaseUrl();

  if (accessToken && projectRef) {
    try {
      await applyViaManagementApi(accessToken, projectRef, sql);
    } catch (e) {
      const status = e && typeof e === "object" && "status" in e ? e.status : undefined;
      const msg = e instanceof Error ? e.message : String(e);
      if (databaseUrl && (status === 401 || status === 403)) {
        console.warn(`\n⚠️  Management API unauthorized (${status}). Falling back to direct Postgres…\n`);
        await applyViaPg(databaseUrl, sql);
      } else if (databaseUrl) {
        console.warn(`\n⚠️  Management API error: ${msg}\n   Retrying via direct Postgres…\n`);
        await applyViaPg(databaseUrl, sql);
      } else {
        console.error(`\n❌  Migration failed: ${msg}\n`);
        if (!databaseUrl) {
          console.error(
            "   Fix: add SUPABASE_DB_PASSWORD (Dashboard → Settings → Database) to .env.local so db:apply can use Postgres, " +
              "or create a new access token at https://supabase.com/dashboard/account/tokens\n"
          );
        }
        process.exit(1);
      }
    }
  } else if (databaseUrl) {
    await applyViaPg(databaseUrl, sql);
  } else {
    console.error(
      [
        "",
        "❌  No credentials provided.",
        "",
        "Use one of:",
        "  • SUPABASE_ACCESS_TOKEN=<sbp_...> npm run db:apply   (Dashboard → Account → Access Tokens)",
        "  • DATABASE_URL='postgresql://postgres:PASSWORD@db.PROJECT_REF.supabase.co:5432/postgres' npm run db:apply",
        "  • SUPABASE_DB_PASSWORD='...' npm run db:apply   (uses SUPABASE_URL from .env.local for host)",
        "",
      ].join("\n")
    );
    process.exit(1);
  }

  console.log(`   Tables ensured:`);
  console.log(`     • public.course_leads (incl. payment columns)`);
  console.log(`     • public.reading_tests / reading_passages / reading_questions / reading_user_answers`);
  console.log(`     • public.set_updated_at()  +  triggers\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
