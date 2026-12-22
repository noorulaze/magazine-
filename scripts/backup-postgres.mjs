#!/usr/bin/env node
/**
 * AL IRSHAD — Repeatable Independent PostgreSQL Backup Script
 *
 * Exports all tables cleanly from Supabase PostgreSQL to:
 *   data/backups/pg-backup-<timestamp>/al-irshad-pg.json
 *   data/backups/pg-backup-<timestamp>/al-irshad-pg.sql
 *   data/backups/pg-backup-<timestamp>/manifest.json (row counts + SHA-256 digests)
 *
 * Optionally uploads an encrypted/private snapshot to Supabase Storage bucket
 * `al-irshad-private` when --upload-private is passed and service role keys exist.
 *
 * Never prints secrets, connection strings, or subscriber emails to stdout.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";
import { createClient } from "@supabase/supabase-js";

const { Pool } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let val = line.slice(idx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

const TABLES = [
  "categories",
  "app_settings",
  "rate_limits",
  "users",
  "scholar_profile",
  "books",
  "publications",
  "subscribers",
  "contact_messages",
  "notification_campaigns",
  "notification_deliveries",
  "media_assets",
  "audit_logs",
];

function formatSqlValue(v) {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  if (v instanceof Date) return `'${v.toISOString()}'::timestamptz`;
  if (Array.isArray(v) || typeof v === "object") {
    return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  }
  return `'${String(v).replace(/'/g, "''")}'`;
}

async function run() {
  const conn = (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_POOLED ||
    ""
  ).trim();

  if (!conn) {
    throw new Error("Missing DATABASE_URL / POSTGRES_URL. Configure .env.local before running backup.");
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const outDir = path.join(process.cwd(), "data", "backups", `pg-backup-${stamp}`);
  fs.mkdirSync(outDir, { recursive: true });

  const isLocal = conn.includes("localhost") || conn.includes("127.0.0.1") || conn.includes("sslmode=disable");
  const pool = new Pool({
    connectionString: conn,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 2,
  });

  try {
    const exportedTables = {};
    const counts = {};
    const sqlLines = [
      "-- AL IRSHAD Supabase PostgreSQL Backup",
      `-- Exported At: ${new Date().toISOString()}`,
      "BEGIN;",
      "",
    ];

    for (const table of TABLES) {
      const exists = await pool.query(`SELECT to_regclass('public."${table}"') AS t`);
      if (!exists.rows[0]?.t) continue;

      const orderCol = table === "categories" ? "sort_order, slug" : table === "app_settings" || table === "rate_limits" ? "key" : "id";
      const res = await pool.query(`SELECT * FROM public."${table}" ORDER BY ${orderCol}`);
      exportedTables[table] = res.rows;
      counts[table] = res.rows.length;

      if (res.rows.length > 0) {
        const cols = Object.keys(res.rows[0]).map((c) => `"${c}"`).join(", ");
        for (const row of res.rows) {
          const vals = Object.values(row).map(formatSqlValue).join(", ");
          sqlLines.push(
            `INSERT INTO public."${table}" (${cols}) VALUES (${vals}) ON CONFLICT DO NOTHING;`
          );
        }
        sqlLines.push("");
      }
    }

    for (const seqTable of ["users", "books", "publications", "subscribers", "contact_messages", "notification_campaigns", "notification_deliveries", "media_assets", "audit_logs"]) {
      if (counts[seqTable] !== undefined) {
        sqlLines.push(
          `SELECT setval(pg_get_serial_sequence('public.${seqTable}', 'id'), COALESCE((SELECT MAX(id) FROM public."${seqTable}"), 1), EXISTS (SELECT 1 FROM public."${seqTable}"));`
        );
      }
    }
    sqlLines.push("COMMIT;");

    const jsonPath = path.join(outDir, "al-irshad-pg.json");
    const sqlPath = path.join(outDir, "al-irshad-pg.sql");
    fs.writeFileSync(jsonPath, JSON.stringify({ exportedAt: new Date().toISOString(), counts, tables: exportedTables }, null, 2), "utf8");
    fs.writeFileSync(sqlPath, sqlLines.join("\n"), "utf8");

    const jsonHash = crypto.createHash("sha256").update(fs.readFileSync(jsonPath)).digest("hex");
    const sqlHash = crypto.createHash("sha256").update(fs.readFileSync(sqlPath)).digest("hex");

    const manifest = {
      createdAt: new Date().toISOString(),
      counts,
      files: {
        "al-irshad-pg.json": { sha256: jsonHash, bytes: fs.statSync(jsonPath).size },
        "al-irshad-pg.sql": { sha256: sqlHash, bytes: fs.statSync(sqlPath).size },
      },
    };
    const manifestPath = path.join(outDir, "manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), "utf8");

    let uploadedPrivate = false;
    if (process.argv.includes("--upload-private")) {
      const sbUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
      const sbService = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "").trim();
      if (!sbUrl || !sbService) {
        throw new Error("--upload-private requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
      }
      const sb = createClient(sbUrl, sbService, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await sb.storage
        .from("al-irshad-private")
        .upload(`backups/pg-backup-${stamp}/al-irshad-pg.json`, fs.readFileSync(jsonPath), {
          contentType: "application/json",
          upsert: false,
        });
      if (error) throw new Error(`Private bucket upload failed: ${error.message}`);
      uploadedPrivate = true;
    }

    console.log(JSON.stringify({ ok: true, backupDir: outDir, counts, uploadedPrivate, manifestPath }, null, 2));
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error("BACKUP_FAILED:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
