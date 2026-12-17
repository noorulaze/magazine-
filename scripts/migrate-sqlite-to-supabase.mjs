#!/usr/bin/env node
/**
 * AL IRSHAD — Repeatable, Idempotent SQLite -> Supabase PostgreSQL Migrator
 *
 * Reads ONLY from a verified SQLite working copy (never modifies data/al-irshad.db),
 * upserts all records inside a single PostgreSQL transaction with automatic rollback
 * on error, syncs IDENTITY sequences, registers static media assets, and verifies
 * full source-vs-destination parity.
 *
 * Usage:
 *   node scripts/migrate-sqlite-to-supabase.mjs
 *   node scripts/migrate-sqlite-to-supabase.mjs --verify-only
 *   node scripts/migrate-sqlite-to-supabase.mjs --source data/backups/sqlite-backup-2026-12-14/al-irshad-working.db
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import initSqlJs from "sql.js";
import pg from "pg";

const { Pool } = pg;

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(process.cwd(), ".env.local"));
loadEnvFile(path.join(process.cwd(), ".env"));

function parseArg(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith("--")) {
    return process.argv[idx + 1];
  }
  return null;
}

const hasFlag = (flag) => process.argv.includes(flag);

const DEFAULT_WORKING_DB = path.join(
  process.cwd(),
  "data",
  "backups",
  "sqlite-backup-2026-12-14",
  "al-irshad-working.db"
);
const ORIGINAL_DB = path.join(process.cwd(), "data", "al-irshad.db");

function safeJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw || "[]"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function querySqliteRows(db, sql) {
  const res = db.exec(sql);
  if (!res.length) return [];
  const { columns, values } = res[0];
  return values.map((row) => {
    const obj = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

function getConnString() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_POOLED ||
    ""
  ).trim();
}

async function verifyParity(sqliteDb, pgClient) {
  const tables = [
    "users",
    "scholar_profile",
    "books",
    "publications",
    "subscribers",
    "notification_campaigns",
    "notification_deliveries",
    "app_settings",
    "rate_limits",
  ];

  const mismatches = [];
  const summary = {};

  for (const table of tables) {
    const srcCount = Number(
      sqliteDb.exec(`SELECT COUNT(*) FROM "${table}"`)[0]?.values?.[0]?.[0] ?? 0
    );
    const dstRes = await pgClient.query(`SELECT COUNT(*) AS c FROM public."${table}"`);
    const dstCount = Number(dstRes.rows[0]?.c ?? 0);
    summary[table] = { source: srcCount, destination: dstCount };
    if (srcCount !== dstCount) {
      mismatches.push(`Row count mismatch on ${table}: sqlite=${srcCount}, pg=${dstCount}`);
    }
  }

  // Deep field parity: books
  const srcBooks = querySqliteRows(
    sqliteDb,
    "SELECT id, slug, title, status, featured, published_at, length(full_description) AS desc_len FROM books ORDER BY id ASC"
  );
  const dstBooksRes = await pgClient.query(
    "SELECT id, slug, title, status, featured, published_at, char_length(full_description) AS desc_len FROM public.books ORDER BY id ASC"
  );
  if (srcBooks.length !== dstBooksRes.rows.length) {
    mismatches.push("Books collection length mismatch");
  } else {
    for (let i = 0; i < srcBooks.length; i++) {
      const s = srcBooks[i];
      const d = dstBooksRes.rows[i];
      if (
        Number(s.id) !== Number(d.id) ||
        s.slug !== d.slug ||
        s.title !== d.title ||
        s.status !== d.status ||
        Boolean(Number(s.featured)) !== Boolean(d.featured) ||
        s.published_at !== d.published_at ||
        Number(s.desc_len) !== Number(d.desc_len)
      ) {
        mismatches.push(`Book mismatch at id=${s.id} (slug=${s.slug})`);
      }
    }
  }

  // Deep field parity: publications
  const srcPubs = querySqliteRows(
    sqliteDb,
    "SELECT id, slug, title, category, status, featured, hero_featured, reading_minutes, book_id, published_at, length(content_html) AS html_len FROM publications ORDER BY id ASC"
  );
  const dstPubsRes = await pgClient.query(
    "SELECT id, slug, title, category, status, featured, hero_featured, reading_minutes, book_id, published_at, char_length(content_html) AS html_len FROM public.publications ORDER BY id ASC"
  );
  if (srcPubs.length !== dstPubsRes.rows.length) {
    mismatches.push("Publications collection length mismatch");
  } else {
    for (let i = 0; i < srcPubs.length; i++) {
      const s = srcPubs[i];
      const d = dstPubsRes.rows[i];
      const sBook = s.book_id === null ? null : Number(s.book_id);
      const dBook = d.book_id === null ? null : Number(d.book_id);
      if (
        Number(s.id) !== Number(d.id) ||
        s.slug !== d.slug ||
        s.title !== d.title ||
        s.category !== d.category ||
        s.status !== d.status ||
        Boolean(Number(s.featured)) !== Boolean(d.featured) ||
        Boolean(Number(s.hero_featured)) !== Boolean(d.hero_featured) ||
        Number(s.reading_minutes) !== Number(d.reading_minutes) ||
        sBook !== dBook ||
        s.published_at !== d.published_at ||
        Number(s.html_len) !== Number(d.html_len)
      ) {
        mismatches.push(`Publication mismatch at id=${s.id} (slug=${s.slug})`);
      }
    }
  }

  // Deep field parity: scholar_profile
  const srcProf = querySqliteRows(sqliteDb, "SELECT id, name, title, portrait_url FROM scholar_profile ORDER BY id ASC");
  const dstProfRes = await pgClient.query("SELECT id, name, title, portrait_url FROM public.scholar_profile ORDER BY id ASC");
  if (srcProf.length !== dstProfRes.rows.length) {
    mismatches.push("scholar_profile row count mismatch");
  } else if (srcProf[0]) {
    if (
      Number(srcProf[0].id) !== Number(dstProfRes.rows[0].id) ||
      srcProf[0].name !== dstProfRes.rows[0].name ||
      srcProf[0].title !== dstProfRes.rows[0].title ||
      srcProf[0].portrait_url !== dstProfRes.rows[0].portrait_url
    ) {
      mismatches.push("scholar_profile field mismatch");
    }
  }

  return { summary, mismatches };
}

async function run() {
  const sourcePath = path.resolve(parseArg("--source") || DEFAULT_WORKING_DB);
  const verifyOnly = hasFlag("--verify-only");

  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Verified SQLite working copy not found: ${sourcePath}`);
  }
  if (path.resolve(sourcePath) === path.resolve(ORIGINAL_DB)) {
    throw new Error("Safety stop: never migrate directly from the live data/al-irshad.db file. Use a verified working copy.");
  }

  const conn = getConnString();
  if (!conn) {
    throw new Error(
      "Missing PostgreSQL connection string (DATABASE_URL / POSTGRES_URL). Configure it in .env.local before running."
    );
  }

  const SQL = await initSqlJs();
  const buf = fs.readFileSync(sourcePath);
  const sqliteSha = crypto.createHash("sha256").update(buf).digest("hex");
  const sqliteDb = new SQL.Database(buf);
  const integrity = sqliteDb.exec("PRAGMA integrity_check")[0]?.values?.[0]?.[0];
  if (integrity !== "ok") {
    throw new Error(`SQLite working copy failed integrity check: ${integrity}`);
  }

  const isLocal =
    conn.includes("localhost") ||
    conn.includes("127.0.0.1") ||
    conn.includes("sslmode=disable");

  const pool = new Pool({
    connectionString: conn,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 2,
  });

  const client = await pool.connect();

  try {
    console.log(JSON.stringify({ phase: "source_verified", sourcePath, sqliteSha256Prefix: sqliteSha.slice(0, 12), integrity }));

    if (!verifyOnly) {
      await client.query("BEGIN");

      // 1. users
      const users = querySqliteRows(sqliteDb, "SELECT * FROM users ORDER BY id ASC");
      for (const u of users) {
        await client.query(
          `INSERT INTO public.users (id, email, name, password_hash, role, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $6::timestamptz)
           ON CONFLICT (id) DO UPDATE SET
             email = EXCLUDED.email,
             name = EXCLUDED.name,
             password_hash = EXCLUDED.password_hash,
             role = EXCLUDED.role`,
          [Number(u.id), u.email, u.name, u.password_hash, u.role || "admin", u.created_at]
        );
      }

      // 2. scholar_profile
      const profiles = querySqliteRows(sqliteDb, "SELECT * FROM scholar_profile ORDER BY id ASC");
      for (const p of profiles) {
        await client.query(
          `INSERT INTO public.scholar_profile (
             id, name, title, tagline, portrait_url, short_bio, education,
             literary_contributions, intellectual_journey, milestones_json,
             social_x, social_instagram, social_facebook, social_telegram, contact_email, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16::timestamptz)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             title = EXCLUDED.title,
             tagline = EXCLUDED.tagline,
             portrait_url = EXCLUDED.portrait_url,
             short_bio = EXCLUDED.short_bio,
             education = EXCLUDED.education,
             literary_contributions = EXCLUDED.literary_contributions,
             intellectual_journey = EXCLUDED.intellectual_journey,
             milestones_json = EXCLUDED.milestones_json,
             social_x = EXCLUDED.social_x,
             social_instagram = EXCLUDED.social_instagram,
             social_facebook = EXCLUDED.social_facebook,
             social_telegram = EXCLUDED.social_telegram,
             contact_email = EXCLUDED.contact_email,
             updated_at = EXCLUDED.updated_at`,
          [
            Number(p.id),
            p.name,
            p.title,
            p.tagline,
            p.portrait_url,
            p.short_bio,
            p.education,
            p.literary_contributions,
            p.intellectual_journey,
            JSON.stringify(safeJsonArray(p.milestones_json)),
            p.social_x || "",
            p.social_instagram || "",
            p.social_facebook || "",
            p.social_telegram || "",
            p.contact_email || "",
            p.updated_at,
          ]
        );
      }

      // 3. books
      const books = querySqliteRows(sqliteDb, "SELECT * FROM books ORDER BY id ASC");
      for (const b of books) {
        await client.query(
          `INSERT INTO public.books (
             id, title, slug, author, short_description, full_description, cover_image,
             publication_year, publisher, pages_count, edition, isbn, toc_json,
             featured, status, published_at, notification_sent_at, notification_count,
             created_at, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14,$15,$16,$17::timestamptz,$18,$19::timestamptz,$20::timestamptz)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             slug = EXCLUDED.slug,
             author = EXCLUDED.author,
             short_description = EXCLUDED.short_description,
             full_description = EXCLUDED.full_description,
             cover_image = EXCLUDED.cover_image,
             publication_year = EXCLUDED.publication_year,
             publisher = EXCLUDED.publisher,
             pages_count = EXCLUDED.pages_count,
             edition = EXCLUDED.edition,
             isbn = EXCLUDED.isbn,
             toc_json = EXCLUDED.toc_json,
             featured = EXCLUDED.featured,
             status = EXCLUDED.status,
             published_at = EXCLUDED.published_at,
             notification_sent_at = EXCLUDED.notification_sent_at,
             notification_count = EXCLUDED.notification_count,
             updated_at = EXCLUDED.updated_at`,
          [
            Number(b.id),
            b.title,
            b.slug,
            b.author,
            b.short_description,
            b.full_description,
            b.cover_image,
            b.publication_year || "",
            b.publisher || "",
            b.pages_count || "",
            b.edition || "",
            b.isbn || "",
            JSON.stringify(safeJsonArray(b.toc_json)),
            Boolean(Number(b.featured)),
            b.status || "published",
            b.published_at,
            b.notification_sent_at || null,
            Number(b.notification_count ?? 0),
            b.created_at,
            b.updated_at,
          ]
        );
      }

      // 4. publications
      const pubs = querySqliteRows(sqliteDb, "SELECT * FROM publications ORDER BY id ASC");
      for (const p of pubs) {
        await client.query(
          `INSERT INTO public.publications (
             id, title, slug, category, excerpt, content_html, cover_image, author_name,
             tags_json, status, featured, hero_featured, reading_minutes, book_id,
             published_at, notification_sent_at, notification_count, created_at, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15,$16::timestamptz,$17,$18::timestamptz,$19::timestamptz)
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             slug = EXCLUDED.slug,
             category = EXCLUDED.category,
             excerpt = EXCLUDED.excerpt,
             content_html = EXCLUDED.content_html,
             cover_image = EXCLUDED.cover_image,
             author_name = EXCLUDED.author_name,
             tags_json = EXCLUDED.tags_json,
             status = EXCLUDED.status,
             featured = EXCLUDED.featured,
             hero_featured = EXCLUDED.hero_featured,
             reading_minutes = EXCLUDED.reading_minutes,
             book_id = EXCLUDED.book_id,
             published_at = EXCLUDED.published_at,
             notification_sent_at = EXCLUDED.notification_sent_at,
             notification_count = EXCLUDED.notification_count,
             updated_at = EXCLUDED.updated_at`,
          [
            Number(p.id),
            p.title,
            p.slug,
            p.category,
            p.excerpt,
            p.content_html,
            p.cover_image,
            p.author_name,
            JSON.stringify(safeJsonArray(p.tags_json)),
            p.status || "published",
            Boolean(Number(p.featured)),
            Boolean(Number(p.hero_featured)),
            Number(p.reading_minutes || 5),
            p.book_id === null || p.book_id === undefined ? null : Number(p.book_id),
            p.published_at,
            p.notification_sent_at || null,
            Number(p.notification_count ?? 0),
            p.created_at,
            p.updated_at,
          ]
        );
      }

      // 5. subscribers
      const subs = querySqliteRows(sqliteDb, "SELECT * FROM subscribers ORDER BY id ASC");
      for (const s of subs) {
        await client.query(
          `INSERT INTO public.subscribers (
             id, name, email, status, unsubscribe_token, subscribed_at, unsubscribed_at, created_at, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6::timestamptz,$7::timestamptz,$8::timestamptz,$9::timestamptz)
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             email = EXCLUDED.email,
             status = EXCLUDED.status,
             unsubscribe_token = EXCLUDED.unsubscribe_token,
             subscribed_at = EXCLUDED.subscribed_at,
             unsubscribed_at = EXCLUDED.unsubscribed_at,
             updated_at = EXCLUDED.updated_at`,
          [
            Number(s.id),
            s.name || "",
            s.email,
            s.status || "active",
            s.unsubscribe_token,
            s.subscribed_at || s.created_at,
            s.unsubscribed_at || null,
            s.created_at,
            s.updated_at || s.created_at,
          ]
        );
      }

      // 6. notification_campaigns
      const campaigns = querySqliteRows(sqliteDb, "SELECT * FROM notification_campaigns ORDER BY id ASC");
      for (const c of campaigns) {
        await client.query(
          `INSERT INTO public.notification_campaigns (
             id, item_type, item_id, item_title, item_slug, category, provider,
             status, total_recipients, sent_count, failed_count, error_summary, triggered_by, created_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::timestamptz)
           ON CONFLICT (id) DO NOTHING`,
          [
            Number(c.id),
            c.item_type,
            Number(c.item_id),
            c.item_title,
            c.item_slug,
            c.category,
            c.provider,
            c.status,
            Number(c.total_recipients ?? 0),
            Number(c.sent_count ?? 0),
            Number(c.failed_count ?? 0),
            c.error_summary || "",
            c.triggered_by ? Number(c.triggered_by) : null,
            c.created_at,
          ]
        );
      }

      // 7. notification_deliveries
      const deliveries = querySqliteRows(sqliteDb, "SELECT * FROM notification_deliveries ORDER BY id ASC");
      for (const d of deliveries) {
        await client.query(
          `INSERT INTO public.notification_deliveries (
             id, campaign_id, subscriber_id, recipient_email, item_type, item_id,
             provider_message_id, status, error_message, created_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::timestamptz)
           ON CONFLICT (id) DO NOTHING`,
          [
            Number(d.id),
            Number(d.campaign_id),
            d.subscriber_id ? Number(d.subscriber_id) : null,
            d.recipient_email,
            d.item_type,
            Number(d.item_id),
            d.provider_message_id || null,
            d.status,
            d.error_message || "",
            d.created_at,
          ]
        );
      }

      // 8. app_settings & rate_limits
      const settings = querySqliteRows(sqliteDb, "SELECT * FROM app_settings");
      for (const st of settings) {
        await client.query(
          `INSERT INTO public.app_settings (key, value, updated_at)
           VALUES ($1, $2, $3::timestamptz)
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at`,
          [st.key, st.value, st.updated_at]
        );
      }

      const limits = querySqliteRows(sqliteDb, "SELECT * FROM rate_limits");
      for (const rl of limits) {
        await client.query(
          `INSERT INTO public.rate_limits (key, count, reset_at)
           VALUES ($1, $2, $3)
           ON CONFLICT (key) DO UPDATE SET count = EXCLUDED.count, reset_at = EXCLUDED.reset_at`,
          [rl.key, Number(rl.count), Number(rl.reset_at)]
        );
      }

      // 9. Sync PostgreSQL IDENTITY sequences so subsequent inserts never clash
      for (const seqTable of [
        "users",
        "books",
        "publications",
        "subscribers",
        "notification_campaigns",
        "notification_deliveries",
        "media_assets",
        "audit_logs",
      ]) {
        await client.query(
          `SELECT setval(
             pg_get_serial_sequence('public.${seqTable}', 'id'),
             COALESCE((SELECT MAX(id) FROM public."${seqTable}"), 1),
             EXISTS (SELECT 1 FROM public."${seqTable}")
           )`
        );
      }

      // 10. Register static editorial artwork in media_assets if missing
      const publicImgDir = path.join(process.cwd(), "public", "images");
      if (fs.existsSync(publicImgDir)) {
        const files = fs.readdirSync(publicImgDir).filter((f) => /\.(jpg|jpeg|png|webp|gif)$/i.test(f));
        for (const f of files) {
          const full = path.join(publicImgDir, f);
          const stat = fs.statSync(full);
          const sha256 = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
          const ext = path.extname(f).toLowerCase();
          const mime =
            ext === ".webp"
              ? "image/webp"
              : ext === ".png"
                ? "image/png"
                : ext === ".gif"
                  ? "image/gif"
                  : "image/jpeg";
          await client.query(
            `INSERT INTO public.media_assets (
               storage_provider, bucket, object_path, public_url, original_filename, mime_type, byte_size, sha256, is_public
             ) VALUES ('static', 'public-images', $1, $2, $3, $4, $5, $6, TRUE)
             ON CONFLICT (public_url) DO NOTHING`,
            [f, `/images/${f}`, f, mime, stat.size, sha256]
          );
        }
      }

      await client.query("COMMIT");
      console.log(JSON.stringify({ phase: "migration_committed" }));
    }

    const { summary, mismatches } = await verifyParity(sqliteDb, client);
    console.log(JSON.stringify({ phase: "parity_check", summary, mismatches }, null, 2));

    if (mismatches.length > 0) {
      throw new Error(`Migration parity verification failed:\n${mismatches.join("\n")}`);
    }
    console.log("MIGRATION_VERIFICATION: PASSED");
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore if outside tx
    }
    console.error("MIGRATION_FAILED:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run();
