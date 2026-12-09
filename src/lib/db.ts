import initSqlJs, { type Database as SqlJsDatabase, type SqlValue } from "sql.js";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "al-irshad.db");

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

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  persist(): void {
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
  var __alIrshadSeeded: boolean | undefined;
}

function initSchema(db: CompatDatabase) {
  db.exec(`
    PRAGMA foreign_keys = ON;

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
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export async function getDb(): Promise<CompatDatabase> {
  if (global.__alIrshadCompatDb) {
    return global.__alIrshadCompatDb;
  }

  if (!global.__alIrshadDbPromise) {
    global.__alIrshadDbPromise = (async () => {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }

      const wasmPath = path.join(
        process.cwd(),
        "node_modules",
        "sql.js",
        "dist",
        "sql-wasm.wasm"
      );
      const wasmBinary = fs.readFileSync(wasmPath);
      const SQL = await initSqlJs({ wasmBinary: wasmBinary.buffer.slice(wasmBinary.byteOffset, wasmBinary.byteOffset + wasmBinary.byteLength) });

      let rawDb: SqlJsDatabase;
      if (fs.existsSync(DB_PATH)) {
        const fileBuffer = fs.readFileSync(DB_PATH);
        rawDb = new SQL.Database(fileBuffer);
      } else {
        rawDb = new SQL.Database();
      }

      const compat = new CompatDatabase(rawDb);
      initSchema(compat);
      global.__alIrshadCompatDb = compat;
      return compat;
    })();
  }

  return global.__alIrshadDbPromise;
}
