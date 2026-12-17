#!/usr/bin/env node
/**
 * AL IRSHAD — Verified PostgreSQL Backup Verification & Restore Script
 *
 * Validates backup manifest SHA-256 digests first, then restores a verified
 * pg-backup-<timestamp> directory cleanly inside a single transaction.
 * Requires explicit --confirm-restore flag before modifying target database.
 *
 * Usage:
 *   node scripts/restore-postgres.mjs --dir data/backups/pg-backup-... --verify-only
 *   node scripts/restore-postgres.mjs --dir data/backups/pg-backup-... --confirm-restore
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";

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

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return null;
}

async function run() {
  const dirArg = parseArg("--dir");
  if (!dirArg) {
    throw new Error("Specify --dir <backup-directory>.");
  }
  const backupDir = path.resolve(dirArg);
  const manifestPath = path.join(backupDir, "manifest.json");
  const sqlPath = path.join(backupDir, "al-irshad-pg.sql");

  if (!fs.existsSync(manifestPath) || !fs.existsSync(sqlPath)) {
    throw new Error("Backup directory is missing manifest.json or al-irshad-pg.sql.");
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  for (const [filename, meta] of Object.entries(manifest.files || {})) {
    const filePath = path.join(backupDir, filename);
    const actualHash = crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
    if (actualHash !== meta.sha256) {
      throw new Error(`SHA-256 mismatch for ${filename}! Backup may be corrupted.`);
    }
  }
  console.log(JSON.stringify({ phase: "manifest_verified", counts: manifest.counts }));

  if (process.argv.includes("--verify-only")) {
    return;
  }

  if (!process.argv.includes("--confirm-restore")) {
    throw new Error(
      "Restore aborted cleanly. Re-run with --confirm-restore to execute transactional restore into DATABASE_URL."
    );
  }

  const conn = (process.env.DATABASE_URL || process.env.POSTGRES_URL || "").trim();
  if (!conn) {
    throw new Error("Missing DATABASE_URL / POSTGRES_URL.");
  }

  const isLocal = conn.includes("localhost") || conn.includes("127.0.0.1") || conn.includes("sslmode=disable");
  const pool = new Pool({
    connectionString: conn,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 1,
  });

  const sql = fs.readFileSync(sqlPath, "utf8");
  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log(JSON.stringify({ phase: "restore_completed", countsExpected: manifest.counts }));
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error("RESTORE_FAILED:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
