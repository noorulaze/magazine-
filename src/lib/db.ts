import initSqlJs, { type Database as SqlJsDatabase, type SqlValue } from "sql.js";
import { Pool } from "pg";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { InfrastructureStatus } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "al-irshad.db");

export function getPostgresConnectionString(): string {
  return (
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ""
  ).trim();
}

export function isPostgresConfigured(): boolean {
  return Boolean(getPostgresConnectionString());
}

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL);
}

export function isVercelWithoutPersistentDb(): boolean {
  return isVercelRuntime() && !isPostgresConfigured();
}

export class PersistenceUnavailableError extends Error {
  constructor(
    message = "يلزم ربط قاعدة بيانات PostgreSQL دائمة (DATABASE_URL) في بيئة الإنتاج على فيرسل قبل إجراء عمليات الحفظ."
  ) {
    super(message);
    this.name = "PersistenceUnavailableError";
  }
}

export function getInfrastructureStatus(): InfrastructureStatus {
  const pgConfigured = isPostgresConfigured();
  const vercelNoDb = isVercelWithoutPersistentDb();
  return {
    databaseEngine: pgConfigured
      ? "postgres"
      : vercelNoDb
        ? "ephemeral_fallback"
        : "sqlite",
    databaseDurable: pgConfigured || !isVercelRuntime(),
    blobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    emailProviderConfigured: Boolean(
      process.env.RESEND_API_KEY && process.env.EMAIL_FROM
    ),
    sessionSecretConfigured: Boolean(
      process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ),
    customAdminPasswordConfigured: Boolean(process.env.ADMIN_PASSWORD),
  };
}

/* ============================================================
   LOCAL SQLITE (sql.js) COMPATIBILITY ENGINE
   Used for local development & local verification when DATABASE_URL is absent
   ============================================================ */

export class CompatStatement {
  private db: SqlJsDatabase;
  private sql: string;
  private onWrite: () => void;

  constructor(db: SqlJsDatabase, sql: string, onWrite: () => void) {
    this.db = db;
    this.sql = sql;
    this.onWrite = onWrite;
  }

  private normalizeParams(params: unknown[]): SqlValue[] {
    return params.map((p) => {
      if (p === undefined) return null;
      if (typeof p === "boolean") return p ? 1 : 0;
      return p as SqlValue;
    });
  }

  get(...params: unknown[]): unknown {
    const stmt = this.db.prepare(this.sql);
    try {
      const bound = this.normalizeParams(params);
      if (bound.length > 0) stmt.bind(bound);
      if (stmt.step()) {
        return stmt.getAsObject();
      }
      return undefined;
    } finally {
      stmt.free();
    }
  }

  all(...params: unknown[]): unknown[] {
    const stmt = this.db.prepare(this.sql);
    const rows: unknown[] = [];
    try {
      const bound = this.normalizeParams(params);
      if (bound.length > 0) stmt.bind(bound);
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  run(...params: unknown[]): { lastInsertRowid: number; changes: number } {
    const bound = this.normalizeParams(params);
    this.db.run(this.sql, bound);
    const idRes = this.db.exec("SELECT last_insert_rowid() as id");
    const lastId = Number(idRes[0]?.values?.[0]?.[0] ?? 0);
    const changes = this.db.getRowsModified();
    this.onWrite();
    return { lastInsertRowid: lastId, changes };
  }
}

export class CompatDatabase {
  private db: SqlJsDatabase;
  private writable: boolean;

  constructor(db: SqlJsDatabase, writable: boolean) {
    this.db = db;
    this.writable = writable;
  }

  persist(): void {
    if (!this.writable) return;
    const data = this.db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }

  exec(sql: string): void {
    this.db.run(sql);
    this.persist();
  }

  prepare(sql: string): CompatStatement {
    return new CompatStatement(this.db, sql, () => this.persist());
  }
}

declare global {
  var __alIrshadCompatDb: CompatDatabase | undefined;
  var __alIrshadDbPromise: Promise<CompatDatabase> | undefined;
  var __alIrshadPgPool: Pool | undefined;
  var __alIrshadPgReadyPromise: Promise<Pool> | undefined;
  var __alIrshadSeeded: boolean | undefined;
}

function sqliteColumnNames(db: CompatDatabase, table: string): Set<string> {
  const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{
    name: string;
  }>;
  return new Set(rows.map((r) => r.name));
}

function initSqliteSchema(db: CompatDatabase) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scholar_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      tagline TEXT NOT NULL,
      portrait_url TEXT NOT NULL,
      short_bio TEXT NOT NULL,
      education TEXT NOT NULL,
      literary_contributions TEXT NOT NULL,
      intellectual_journey TEXT NOT NULL,
      milestones_json TEXT NOT NULL,
      social_x TEXT NOT NULL DEFAULT '',
      social_instagram TEXT NOT NULL DEFAULT '',
      social_facebook TEXT NOT NULL DEFAULT '',
      social_telegram TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      author TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      publication_year TEXT NOT NULL,
      publisher TEXT NOT NULL,
      pages_count TEXT NOT NULL,
      edition TEXT NOT NULL,
      isbn TEXT NOT NULL DEFAULT '',
      toc_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published',
      published_at TEXT NOT NULL,
      notification_sent_at TEXT NULL,
      notification_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS publications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content_html TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      author_name TEXT NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published',
      featured INTEGER NOT NULL DEFAULT 0,
      hero_featured INTEGER NOT NULL DEFAULT 0,
      reading_minutes INTEGER NOT NULL DEFAULT 5,
      book_id INTEGER NULL REFERENCES books(id) ON DELETE SET NULL,
      published_at TEXT NOT NULL,
      notification_sent_at TEXT NULL,
      notification_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_publications_status_date
      ON publications(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_publications_category
      ON publications(category);
    CREATE INDEX IF NOT EXISTS idx_publications_slug
      ON publications(slug);

    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT '',
      email TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      unsubscribe_token TEXT NOT NULL DEFAULT '',
      subscribed_at TEXT NOT NULL DEFAULT '',
      unsubscribed_at TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS notification_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      item_title TEXT NOT NULL,
      item_slug TEXT NOT NULL,
      category TEXT NOT NULL,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      total_recipients INTEGER NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      error_summary TEXT NOT NULL DEFAULT '',
      triggered_by INTEGER NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      campaign_id INTEGER NOT NULL REFERENCES notification_campaigns(id) ON DELETE CASCADE,
      subscriber_id INTEGER NULL REFERENCES subscribers(id) ON DELETE SET NULL,
      recipient_email TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      provider_message_id TEXT NULL,
      status TEXT NOT NULL,
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  // Safe non-destructive migrations for existing SQLite databases
  const pubCols = sqliteColumnNames(db, "publications");
  if (!pubCols.has("notification_sent_at")) {
    db.exec("ALTER TABLE publications ADD COLUMN notification_sent_at TEXT NULL;");
  }
  if (!pubCols.has("notification_count")) {
    db.exec(
      "ALTER TABLE publications ADD COLUMN notification_count INTEGER NOT NULL DEFAULT 0;"
    );
  }

  const bookCols = sqliteColumnNames(db, "books");
  if (!bookCols.has("notification_sent_at")) {
    db.exec("ALTER TABLE books ADD COLUMN notification_sent_at TEXT NULL;");
  }
  if (!bookCols.has("notification_count")) {
    db.exec(
      "ALTER TABLE books ADD COLUMN notification_count INTEGER NOT NULL DEFAULT 0;"
    );
  }

  const subCols = sqliteColumnNames(db, "subscribers");
  if (!subCols.has("status")) {
    db.exec(
      "ALTER TABLE subscribers ADD COLUMN status TEXT NOT NULL DEFAULT 'active';"
    );
  }
  if (!subCols.has("unsubscribe_token")) {
    db.exec(
      "ALTER TABLE subscribers ADD COLUMN unsubscribe_token TEXT NOT NULL DEFAULT '';"
    );
  }
  if (!subCols.has("subscribed_at")) {
    db.exec(
      "ALTER TABLE subscribers ADD COLUMN subscribed_at TEXT NOT NULL DEFAULT '';"
    );
  }
  if (!subCols.has("unsubscribed_at")) {
    db.exec("ALTER TABLE subscribers ADD COLUMN unsubscribed_at TEXT NULL;");
  }
  if (!subCols.has("updated_at")) {
    db.exec(
      "ALTER TABLE subscribers ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';"
    );
  }

  // Backfill legacy subscriber rows cleanly
  const legacySubs = db
    .prepare(
      "SELECT id, created_at, unsubscribe_token, subscribed_at, updated_at FROM subscribers"
    )
    .all() as Array<{
    id: number;
    created_at: string;
    unsubscribe_token: string;
    subscribed_at: string;
    updated_at: string;
  }>;

  for (const row of legacySubs) {
    const token = row.unsubscribe_token || crypto.randomBytes(24).toString("hex");
    const subAt = row.subscribed_at || row.created_at;
    const updAt = row.updated_at || row.created_at;
    if (!row.unsubscribe_token || !row.subscribed_at || !row.updated_at) {
      db.prepare(
        "UPDATE subscribers SET unsubscribe_token = ?, subscribed_at = ?, updated_at = ? WHERE id = ?"
      ).run(token, subAt, updAt, row.id);
    }
  }

  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_subscribers_unsubscribe_token
      ON subscribers(unsubscribe_token);
    CREATE INDEX IF NOT EXISTS idx_subscribers_status
      ON subscribers(status);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_deliveries_unique_item_recipient
      ON notification_deliveries(item_type, item_id, recipient_email);
  `);
}

async function getSqliteDb(): Promise<CompatDatabase> {
  if (global.__alIrshadCompatDb) {
    return global.__alIrshadCompatDb;
  }

  if (!global.__alIrshadDbPromise) {
    global.__alIrshadDbPromise = (async () => {
      const canWriteLocalDisk = !isVercelRuntime();
      if (canWriteLocalDisk) {
        if (!fs.existsSync(DATA_DIR)) {
          fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        if (!fs.existsSync(UPLOADS_DIR)) {
          fs.mkdirSync(UPLOADS_DIR, { recursive: true });
        }
      }

      const wasmPath = path.join(
        process.cwd(),
        "node_modules",
        "sql.js",
        "dist",
        "sql-wasm.wasm"
      );
      const wasmBinary = fs.readFileSync(wasmPath);
      const SQL = await initSqlJs({
        wasmBinary: wasmBinary.buffer.slice(
          wasmBinary.byteOffset,
          wasmBinary.byteOffset + wasmBinary.byteLength
        ),
      });

      let rawDb: SqlJsDatabase;
      if (canWriteLocalDisk && fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        rawDb = new SQL.Database(fileBuffer);
      } else {
        rawDb = new SQL.Database();
      }

      const compat = new CompatDatabase(rawDb, canWriteLocalDisk);
      initSqliteSchema(compat);
      global.__alIrshadCompatDb = compat;
      return compat;
    })();
  }

  return global.__alIrshadDbPromise;
}

/* ============================================================
   POSTGRESQL PRODUCTION ENGINE (pg Pool)
   ============================================================ */

async function initPostgresSchema(pool: Pool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rate_limits (
      key TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      reset_at BIGINT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scholar_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      tagline TEXT NOT NULL,
      portrait_url TEXT NOT NULL,
      short_bio TEXT NOT NULL,
      education TEXT NOT NULL,
      literary_contributions TEXT NOT NULL,
      intellectual_journey TEXT NOT NULL,
      milestones_json TEXT NOT NULL,
      social_x TEXT NOT NULL DEFAULT '',
      social_instagram TEXT NOT NULL DEFAULT '',
      social_facebook TEXT NOT NULL DEFAULT '',
      social_telegram TEXT NOT NULL DEFAULT '',
      contact_email TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS books (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      author TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      publication_year TEXT NOT NULL,
      publisher TEXT NOT NULL,
      pages_count TEXT NOT NULL,
      edition TEXT NOT NULL,
      isbn TEXT NOT NULL DEFAULT '',
      toc_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'published',
      published_at TEXT NOT NULL,
      notification_sent_at TEXT NULL,
      notification_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS publications (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content_html TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      author_name TEXT NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'published',
      featured INTEGER NOT NULL DEFAULT 0,
      hero_featured INTEGER NOT NULL DEFAULT 0,
      reading_minutes INTEGER NOT NULL DEFAULT 5,
      book_id INTEGER NULL REFERENCES books(id) ON DELETE SET NULL,
      published_at TEXT NOT NULL,
      notification_sent_at TEXT NULL,
      notification_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_publications_status_date
      ON publications(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_publications_category
      ON publications(category);
    CREATE INDEX IF NOT EXISTS idx_publications_slug
      ON publications(slug);

    CREATE TABLE IF NOT EXISTS subscribers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      email TEXT UNIQUE NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      unsubscribe_token TEXT UNIQUE NOT NULL,
      subscribed_at TEXT NOT NULL,
      unsubscribed_at TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_subscribers_status
      ON subscribers(status);

    CREATE TABLE IF NOT EXISTS notification_campaigns (
      id SERIAL PRIMARY KEY,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      item_title TEXT NOT NULL,
      item_slug TEXT NOT NULL,
      category TEXT NOT NULL,
      provider TEXT NOT NULL,
      status TEXT NOT NULL,
      total_recipients INTEGER NOT NULL DEFAULT 0,
      sent_count INTEGER NOT NULL DEFAULT 0,
      failed_count INTEGER NOT NULL DEFAULT 0,
      error_summary TEXT NOT NULL DEFAULT '',
      triggered_by INTEGER NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_deliveries (
      id SERIAL PRIMARY KEY,
      campaign_id INTEGER NOT NULL REFERENCES notification_campaigns(id) ON DELETE CASCADE,
      subscriber_id INTEGER NULL REFERENCES subscribers(id) ON DELETE SET NULL,
      recipient_email TEXT NOT NULL,
      item_type TEXT NOT NULL,
      item_id INTEGER NOT NULL,
      provider_message_id TEXT NULL,
      status TEXT NOT NULL,
      error_message TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_deliveries_unique_item_recipient
      ON notification_deliveries(item_type, item_id, recipient_email);
  `);
}

async function getPgPool(): Promise<Pool> {
  if (global.__alIrshadPgReadyPromise) {
    return global.__alIrshadPgReadyPromise;
  }

  global.__alIrshadPgReadyPromise = (async () => {
    const conn = getPostgresConnectionString();
    const isLocal =
      conn.includes("localhost") ||
      conn.includes("127.0.0.1") ||
      conn.includes("sslmode=disable");

    const pool =
      global.__alIrshadPgPool ||
      new Pool({
        connectionString: conn,
        ssl: isLocal ? undefined : { rejectUnauthorized: false },
        max: 5,
      });

    global.__alIrshadPgPool = pool;
    await initPostgresSchema(pool);
    return pool;
  })();

  return global.__alIrshadPgReadyPromise;
}

/* ============================================================
   UNIFIED ASYNC DATABASE QUERY HELPERS
   ============================================================ */

function convertQuestionPlaceholdersToPg(sql: string): string {
  let index = 0;
  let inSingle = false;
  let out = "";

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== "\\") {
      if (inSingle && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      out += ch;
      continue;
    }
    if (ch === "?" && !inSingle) {
      index += 1;
      out += `$${index}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function normalizePgParams(params: unknown[]): unknown[] {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === "boolean") return p ? 1 : 0;
    return p;
  });
}

export async function dbGet<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | undefined> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const pgSql = convertQuestionPlaceholdersToPg(sql);
    const res = await pool.query(pgSql, normalizePgParams(params));
    return res.rows[0] as T | undefined;
  }
  const sqlite = await getSqliteDb();
  return sqlite.prepare(sql).get(...params) as T | undefined;
}

export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const pgSql = convertQuestionPlaceholdersToPg(sql);
    const res = await pool.query(pgSql, normalizePgParams(params));
    return res.rows as T[];
  }
  const sqlite = await getSqliteDb();
  return sqlite.prepare(sql).all(...params) as T[];
}

export async function dbRun(
  sql: string,
  params: unknown[] = []
): Promise<{ lastInsertId: number; changes: number }> {
  if (isPostgresConfigured()) {
    const pool = await getPgPool();
    const pgSql = convertQuestionPlaceholdersToPg(sql);
    const res = await pool.query(pgSql, normalizePgParams(params));
    const firstId = res.rows?.[0]?.id;
    return {
      lastInsertId: firstId !== undefined ? Number(firstId) : 0,
      changes: Number(res.rowCount ?? 0),
    };
  }
  if (isVercelRuntime()) {
    throw new PersistenceUnavailableError();
  }
  const sqlite = await getSqliteDb();
  const info = sqlite.prepare(sql).run(...params);
  return { lastInsertId: Number(info.lastInsertRowid), changes: info.changes };
}

export async function dbInsert(
  sql: string,
  params: unknown[] = []
): Promise<{ lastInsertId: number; changes: number }> {
  if (isPostgresConfigured()) {
    const cleaned = sql.trim().replace(/;$/, "");
    const withReturning = /\bRETURNING\b/i.test(cleaned)
      ? cleaned
      : `${cleaned} RETURNING id`;
    const pool = await getPgPool();
    const pgSql = convertQuestionPlaceholdersToPg(withReturning);
    const res = await pool.query(pgSql, normalizePgParams(params));
    return {
      lastInsertId: Number(res.rows?.[0]?.id ?? 0),
      changes: Number(res.rowCount ?? 0),
    };
  }
  if (isVercelRuntime()) {
    throw new PersistenceUnavailableError();
  }
  const sqlite = await getSqliteDb();
  const info = sqlite.prepare(sql).run(...params);
  return { lastInsertId: Number(info.lastInsertRowid), changes: info.changes };
}

export async function assertPersistentWritesReady(): Promise<void> {
  if (isVercelWithoutPersistentDb()) {
    throw new PersistenceUnavailableError();
  }
}

declare global {
  var __alIrshadMemoryRateLimits:
    | Map<string, { count: number; resetAt: number }>
    | undefined;
}

export async function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; retryAfterSeconds: number }> {
  const now = Date.now();
  // When Postgres is not yet connected on Vercel, enforce an in-memory per-instance rate limit
  if (isVercelWithoutPersistentDb()) {
    if (!global.__alIrshadMemoryRateLimits) {
      global.__alIrshadMemoryRateLimits = new Map();
    }
    const store = global.__alIrshadMemoryRateLimits;
    if (store.size > 500) {
      for (const [k, entry] of store.entries()) {
        if (entry.resetAt <= now) store.delete(k);
      }
    }
    const existing = store.get(key);
    if (!existing || existing.resetAt <= now) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }
    if (existing.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      };
    }
    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  const existing = await dbGet<{ count: number | string; reset_at: number | string }>(
    "SELECT count, reset_at FROM rate_limits WHERE key = ? LIMIT 1",
    [key]
  );

  if (!existing || Number(existing.reset_at) <= now) {
    const resetAt = now + windowMs;
    await dbRun(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
      [key, resetAt]
    );
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  const currentCount = Number(existing.count);
  const resetAt = Number(existing.reset_at);
  if (currentCount >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
    };
  }

  await dbRun("UPDATE rate_limits SET count = count + 1 WHERE key = ?", [key]);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - (currentCount + 1)),
    retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now) / 1000)),
  };
}
