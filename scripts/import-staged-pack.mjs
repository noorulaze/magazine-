#!/usr/bin/env node
/**
 * AL IRSHAD — Idempotent Staging Content Pack Importer
 *
 * Imports verified, verbatim Arabic writings from `staging/content-pack-stage.json`
 * into Supabase PostgreSQL WITHOUT modifying existing publications, overwriting
 * backups, or duplicating records.
 *
 * Refuses to execute database writes until `DATABASE_URL` (or `POSTGRES_URL`) is
 * configured and `--apply` is explicitly supplied.
 *
 * Usage:
 *   node scripts/import-staged-pack.mjs --dry-run
 *   node scripts/import-staged-pack.mjs --apply
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";

const { Pool } = pg;

const ALLOWED_ACTIVE_CATEGORIES = new Set([
  "reviews",
  "articles",
  "poetry",
  "stories",
  "opinions",
]);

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

const hasFlag = (flag) => process.argv.includes(flag);

function getConnString() {
  return (
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL_POOLED ||
    ""
  ).trim();
}

function normalizeTitle(title) {
  return String(title || "")
    .trim()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/\s+/g, " ");
}

function validateStageBundle(bundle) {
  if (!bundle || !Array.isArray(bundle.verifiedPublications)) {
    throw new Error("Invalid staging bundle: missing verifiedPublications array.");
  }

  const seenSlugs = new Set();
  const seenTitles = new Set();

  for (const pub of bundle.verifiedPublications) {
    if (!pub.slug || typeof pub.slug !== "string") {
      throw new Error(`Invalid publication slug on manifest #${pub.manifestIndex}`);
    }
    if (!pub.title || typeof pub.title !== "string") {
      throw new Error(`Missing title on slug ${pub.slug}`);
    }
    if (!ALLOWED_ACTIVE_CATEGORIES.has(pub.category)) {
      throw new Error(`Invalid active category '${pub.category}' on slug ${pub.slug}`);
    }
    if (seenSlugs.has(pub.slug)) {
      throw new Error(`Duplicate slug in staging bundle: ${pub.slug}`);
    }
    const normTitle = normalizeTitle(pub.title);
    if (seenTitles.has(normTitle)) {
      throw new Error(`Duplicate title in staging bundle: ${pub.title}`);
    }
    seenSlugs.add(pub.slug);
    seenTitles.add(normTitle);

    if (pub.coverImage) {
      const relAsset = pub.coverImage.replace(/^\/+/, "");
      const absAsset = path.join(process.cwd(), "public", relAsset);
      if (!fs.existsSync(absAsset)) {
        throw new Error(`Missing coverImage file on disk for ${pub.slug}: ${absAsset}`);
      }
    }
  }
}

async function run() {
  const stagePath = path.join(process.cwd(), "staging", "content-pack-stage.json");
  if (!fs.existsSync(stagePath)) {
    throw new Error(`Missing staging bundle at ${stagePath}`);
  }

  const bundle = JSON.parse(fs.readFileSync(stagePath, "utf8"));
  validateStageBundle(bundle);

  const isApply = hasFlag("--apply");
  const isDryRun = hasFlag("--dry-run") || !isApply;

  console.log(
    JSON.stringify(
      {
        mode: isApply ? "apply" : "dry-run",
        verifiedReadyCount: bundle.verifiedPublications.length,
        heldCorruptedCount: bundle.contentSourceIssues?.corruptedPdfTextLayer?.length ?? 0,
        missingSourceCount: bundle.contentSourceIssues?.missingSourceFiles?.length ?? 0,
        duplicatesSkippedCount: bundle.contentSourceIssues?.duplicateFiles?.length ?? 0,
      },
      null,
      2
    )
  );

  if (isDryRun) {
    for (const pub of bundle.verifiedPublications) {
      console.log(
        `DRY_RUN: [#${pub.manifestIndex}] ${pub.slug} | category=${pub.category} (${pub.categoryLabelAr}) | cover=${pub.coverImage || "(none)"} | author=${pub.authorName || "(none)"} | readingMinutes=${pub.readingMinutes}`
      );
    }
    if (!isApply) {
      console.log("Dry run validated cleanly. Pass --apply once production/DB readiness blockers are resolved.");
    }
    return;
  }

  const conn = getConnString();
  if (!conn) {
    throw new Error(
      "Blocked: DATABASE_URL / POSTGRES_URL is not configured. Configure Vercel and .env.local before running --apply."
    );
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
    await client.query("BEGIN");

    const existingRows = await client.query(
      "SELECT id, slug, title FROM public.publications"
    );
    const existingSlugs = new Set(existingRows.rows.map((r) => r.slug));
    const existingTitles = new Set(
      existingRows.rows.map((r) => normalizeTitle(r.title))
    );

    const inserted = [];
    const skipped = [];

    for (const pub of bundle.verifiedPublications) {
      const normTitle = normalizeTitle(pub.title);
      if (existingSlugs.has(pub.slug) || existingTitles.has(normTitle)) {
        skipped.push({ slug: pub.slug, title: pub.title, reason: "already_exists" });
        continue;
      }

      if (pub.coverImage) {
        const relAsset = pub.coverImage.replace(/^\/+/, "");
        const absAsset = path.join(process.cwd(), "public", relAsset);
        const stat = fs.statSync(absAsset);
        const sha256 = crypto
          .createHash("sha256")
          .update(fs.readFileSync(absAsset))
          .digest("hex");
        const objectPath = pub.coverImage.replace(/^\/images\//, "");
        await client.query(
          `INSERT INTO public.media_assets (
             storage_provider, bucket, object_path, public_url, original_filename, mime_type, byte_size, sha256, is_public
           ) VALUES ('static', 'public-images', $1, $2, $3, 'image/jpeg', $4, $5, TRUE)
           ON CONFLICT (public_url) DO NOTHING`,
          [objectPath, pub.coverImage, path.basename(absAsset), stat.size, sha256]
        );
      }

      const res = await client.query(
        `INSERT INTO public.publications (
           title, slug, category, excerpt, content_html, cover_image, author_name,
           tags_json, status, featured, hero_featured, reading_minutes, book_id, published_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8::jsonb, $9, $10, $11, $12, NULL, $13
         ) RETURNING id, slug`,
        [
          pub.title,
          pub.slug,
          pub.category,
          pub.excerpt,
          pub.contentHtml,
          pub.coverImage || "",
          pub.authorName || "",
          JSON.stringify(pub.tags || []),
          pub.status || "published",
          Boolean(pub.featured),
          Boolean(pub.heroFeatured),
          Number(pub.readingMinutes) || 2,
          pub.publishedAt || "",
        ]
      );

      inserted.push(res.rows[0]);
      existingSlugs.add(pub.slug);
      existingTitles.add(normTitle);
    }

    await client.query(
      `SELECT setval(
         pg_get_serial_sequence('public.publications', 'id'),
         COALESCE((SELECT MAX(id) FROM public.publications), 1),
         EXISTS (SELECT 1 FROM public.publications)
       )`
    );

    await client.query("COMMIT");
    console.log(JSON.stringify({ status: "IMPORT_COMMITTED", inserted, skipped }, null, 2));
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // ignore rollback error
    }
    console.error("IMPORT_FAILED:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

run().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
