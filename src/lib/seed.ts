import {
  dbAll,
  dbGet,
  dbInsert,
  dbRun,
  isPostgresConfigured,
  isVercelRuntime,
  isVercelWithoutPersistentDb,
  sqlBool,
} from "./db";
import { getEnvAdminConfig, hashPassword } from "./auth";
import { MOCK_BOOKS, MOCK_PROFILE, MOCK_PUBLICATIONS } from "./mock-data";

export async function ensureSeeded(): Promise<void> {
  if (global.__alIrshadSeeded) return;
  if (isPostgresConfigured() || isVercelRuntime() || isVercelWithoutPersistentDb()) {
    return;
  }

  const now = new Date().toISOString();

  const userCountRow = await dbGet<{ c: number | string }>(
    "SELECT COUNT(*) as c FROM users"
  );
  if (Number(userCountRow?.c ?? 0) === 0) {
    const envCfg = getEnvAdminConfig();
    if (envCfg.configured) {
      const storedHash =
        envCfg.passwordHash || hashPassword(envCfg.plainPassword);
      await dbInsert(
        `INSERT INTO users (email, name, password_hash, role, created_at)
         VALUES (?, ?, ?, 'admin', ?)`,
        [envCfg.username, "مدير الأرشيف", storedHash, now]
      );
      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ('admin_env_fingerprint', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [envCfg.fingerprint, now]
      );
    }
  }

  const profileCountRow = await dbGet<{ c: number | string }>(
    "SELECT COUNT(*) as c FROM scholar_profile"
  );
  if (Number(profileCountRow?.c ?? 0) === 0) {
    await dbRun(
      `INSERT INTO scholar_profile (
        id, name, title, tagline, portrait_url, short_bio, education,
        literary_contributions, intellectual_journey, milestones_json,
        social_x, social_instagram, social_facebook, social_telegram, contact_email, updated_at
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        MOCK_PROFILE.name,
        MOCK_PROFILE.title,
        MOCK_PROFILE.tagline,
        MOCK_PROFILE.portraitUrl,
        MOCK_PROFILE.shortBio,
        MOCK_PROFILE.education,
        MOCK_PROFILE.literaryContributions,
        MOCK_PROFILE.intellectualJourney,
        JSON.stringify(MOCK_PROFILE.milestones),
        MOCK_PROFILE.socialX,
        MOCK_PROFILE.socialInstagram,
        MOCK_PROFILE.socialFacebook,
        MOCK_PROFILE.socialTelegram,
        MOCK_PROFILE.contactEmail,
        now,
      ]
    );
  }

  const bookCountRow = await dbGet<{ c: number | string }>(
    "SELECT COUNT(*) as c FROM books"
  );
  const bookIdByMockId = new Map<number, number>();

  if (Number(bookCountRow?.c ?? 0) === 0) {
    for (const book of MOCK_BOOKS) {
      const inserted = await dbInsert(
        `INSERT INTO books (
          title, slug, author, short_description, full_description, cover_image,
          publication_year, publisher, pages_count, edition, isbn, toc_json,
          featured, status, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          book.title,
          book.slug,
          book.author,
          book.shortDescription,
          book.fullDescription,
          book.coverImage,
          book.publicationYear,
          book.publisher,
          book.pagesCount,
          book.edition,
          book.isbn,
          JSON.stringify(book.toc),
          sqlBool(book.featured),
          book.status,
          book.publishedAt,
          book.createdAt || now,
          book.updatedAt || now,
        ]
      );
      bookIdByMockId.set(book.id, inserted.lastInsertId);
    }
  } else {
    const existingBooks = await dbAll<{ id: number; slug: string }>(
      "SELECT id, slug FROM books ORDER BY id ASC"
    );
    for (const mockBook of MOCK_BOOKS) {
      const match = existingBooks.find((b) => b.slug === mockBook.slug);
      if (match) bookIdByMockId.set(mockBook.id, Number(match.id));
    }
  }

  const pubCountRow = await dbGet<{ c: number | string }>(
    "SELECT COUNT(*) as c FROM publications"
  );
  if (Number(pubCountRow?.c ?? 0) === 0) {
    for (const pub of MOCK_PUBLICATIONS) {
      const mappedBookId =
        pub.bookId !== null ? (bookIdByMockId.get(pub.bookId) ?? null) : null;
      await dbInsert(
        `INSERT INTO publications (
          title, slug, category, excerpt, content_html, cover_image, author_name,
          tags_json, status, featured, hero_featured, reading_minutes, book_id,
          published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pub.title,
          pub.slug,
          pub.category,
          pub.excerpt,
          pub.contentHtml,
          pub.coverImage,
          pub.authorName,
          JSON.stringify(pub.tags),
          pub.status,
          sqlBool(pub.featured),
          sqlBool(pub.heroFeatured),
          pub.readingMinutes,
          mappedBookId,
          pub.publishedAt,
          pub.createdAt || now,
          pub.updatedAt || now,
        ]
      );
    }
  }

  global.__alIrshadSeeded = true;
}
