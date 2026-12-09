import { getDb } from "./db";
import { ensureSeeded } from "./seed";
import type { CategorySlug } from "./constants";
import type { Book, Publication, ScholarMilestone, ScholarProfile } from "./types";

async function dbReady() {
  const db = await getDb();
  await ensureSeeded();
  return db;
}

interface RawPublication {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content_html: string;
  cover_image: string;
  author_name: string;
  tags_json: string;
  status: string;
  featured: number;
  hero_featured: number;
  reading_minutes: number;
  book_id: number | null;
  published_at: string;
  created_at: string;
  updated_at: string;
}

interface RawBook {
  id: number;
  title: string;
  slug: string;
  author: string;
  short_description: string;
  full_description: string;
  cover_image: string;
  publication_year: string;
  publisher: string;
  pages_count: string;
  edition: string;
  isbn: string;
  toc_json: string;
  featured: number;
  status: string;
  published_at: string;
  created_at: string;
  updated_at: string;
}

interface RawScholarProfile {
  id: number;
  name: string;
  title: string;
  tagline: string;
  portrait_url: string;
  short_bio: string;
  education: string;
  literary_contributions: string;
  intellectual_journey: string;
  milestones_json: string;
  social_x: string;
  social_instagram: string;
  social_facebook: string;
  social_telegram: string;
  contact_email: string;
  updated_at: string;
}

function mapPublication(row: RawPublication): Publication {
  let tags: string[] = [];
  try {
    tags = JSON.parse(row.tags_json || "[]");
  } catch {
    tags = [];
  }
  return {
    id: Number(row.id),
    title: row.title,
    slug: row.slug,
    category: row.category as CategorySlug,
    excerpt: row.excerpt,
    contentHtml: row.content_html,
    coverImage: row.cover_image,
    authorName: row.author_name,
    tags,
    status: row.status as "draft" | "published",
    featured: Boolean(row.featured),
    heroFeatured: Boolean(row.hero_featured),
    readingMinutes: Number(row.reading_minutes),
    bookId: row.book_id !== null && row.book_id !== undefined ? Number(row.book_id) : null,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapBook(row: RawBook): Book {
  let toc: string[] = [];
  try {
    toc = JSON.parse(row.toc_json || "[]");
  } catch {
    toc = [];
  }
  return {
    id: Number(row.id),
    title: row.title,
    slug: row.slug,
    author: row.author,
    shortDescription: row.short_description,
    fullDescription: row.full_description,
    coverImage: row.cover_image,
    publicationYear: row.publication_year,
    publisher: row.publisher,
    pagesCount: row.pages_count,
    edition: row.edition,
    isbn: row.isbn,
    toc,
    featured: Boolean(row.featured),
    status: row.status as "draft" | "published",
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapProfile(row: RawScholarProfile): ScholarProfile {
  let milestones: ScholarMilestone[] = [];
  try {
    milestones = JSON.parse(row.milestones_json || "[]");
  } catch {
    milestones = [];
  }
  return {
    id: Number(row.id),
    name: row.name,
    title: row.title,
    tagline: row.tagline,
    portraitUrl: row.portrait_url,
    shortBio: row.short_bio,
    education: row.education,
    literaryContributions: row.literary_contributions,
    intellectualJourney: row.intellectual_journey,
    milestones,
    socialX: row.social_x,
    socialInstagram: row.social_instagram,
    socialFacebook: row.social_facebook,
    socialTelegram: row.social_telegram,
    contactEmail: row.contact_email,
    updatedAt: row.updated_at,
  };
}

export async function getScholarProfile(): Promise<ScholarProfile> {
  const db = await dbReady();
  const row = db
    .prepare("SELECT * FROM scholar_profile WHERE id = 1")
    .get() as RawScholarProfile;
  return mapProfile(row);
}

export async function getHeroPublications(limit = 5): Promise<Publication[]> {
  const db = await dbReady();
  const rows = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND hero_featured = 1
       ORDER BY published_at DESC, id DESC LIMIT ?`
    )
    .all(limit) as RawPublication[];

  if (rows.length === 0) {
    const fallback = db
      .prepare(
        `SELECT * FROM publications WHERE status = 'published'
         ORDER BY published_at DESC, id DESC LIMIT ?`
      )
      .all(limit) as RawPublication[];
    return fallback.map(mapPublication);
  }
  return rows.map(mapPublication);
}

export async function getFeaturedPublications(limit = 4): Promise<Publication[]> {
  const db = await dbReady();
  const rows = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND featured = 1
       ORDER BY published_at DESC, id DESC LIMIT ?`
    )
    .all(limit) as RawPublication[];
  return rows.map(mapPublication);
}

export async function getLatestPublications(limit = 4): Promise<Publication[]> {
  const db = await dbReady();
  const rows = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published'
       ORDER BY published_at DESC, id DESC LIMIT ?`
    )
    .all(limit) as RawPublication[];
  return rows.map(mapPublication);
}

export interface PublicationQueryOptions {
  category?: string;
  search?: string;
  sort?: "newest" | "oldest";
  featuredOnly?: boolean;
  status?: "published" | "draft" | "all";
  page?: number;
  pageSize?: number;
}

export async function queryPublications(
  opts: PublicationQueryOptions = {}
): Promise<{
  items: Publication[];
  total: number;
  totalPages: number;
  page: number;
}> {
  const db = await dbReady();
  const {
    category,
    search,
    sort = "newest",
    featuredOnly = false,
    status = "published",
    page = 1,
    pageSize = 9,
  } = opts;

  const where: string[] = [];
  const params: unknown[] = [];

  if (status !== "all") {
    where.push("status = ?");
    params.push(status);
  }
  if (category && category !== "all") {
    where.push("category = ?");
    params.push(category);
  }
  if (featuredOnly) {
    where.push("featured = 1");
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    where.push("(title LIKE ? OR excerpt LIKE ? OR tags_json LIKE ? OR author_name LIKE ?)");
    params.push(q, q, q, q);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orderBy =
    sort === "oldest"
      ? "ORDER BY published_at ASC, id ASC"
      : "ORDER BY published_at DESC, id DESC";

  const countRow = db
    .prepare(`SELECT COUNT(*) as total FROM publications ${whereClause}`)
    .get(...params) as { total: number };
  const total = Number(countRow?.total ?? 0);

  const safePageSize = Math.max(1, Math.min(50, pageSize));
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const offset = (safePage - 1) * safePageSize;

  const rows = db
    .prepare(
      `SELECT * FROM publications ${whereClause} ${orderBy} LIMIT ? OFFSET ?`
    )
    .all(...params, safePageSize, offset) as RawPublication[];

  return {
    items: rows.map(mapPublication),
    total,
    totalPages,
    page: safePage,
  };
}

export async function getPublicationBySlug(
  slug: string,
  includeDrafts = false
): Promise<Publication | null> {
  const db = await dbReady();
  const decoded = decodeURIComponent(slug);
  const row = db
    .prepare(
      includeDrafts
        ? "SELECT * FROM publications WHERE slug = ? LIMIT 1"
        : "SELECT * FROM publications WHERE slug = ? AND status = 'published' LIMIT 1"
    )
    .get(decoded) as RawPublication | undefined;
  return row ? mapPublication(row) : null;
}

export async function getPublicationById(id: number): Promise<Publication | null> {
  const db = await dbReady();
  const row = db
    .prepare("SELECT * FROM publications WHERE id = ? LIMIT 1")
    .get(id) as RawPublication | undefined;
  return row ? mapPublication(row) : null;
}

export async function getAdjacentPublications(
  publishedAt: string,
  currentId: number
): Promise<{ prev: Publication | null; next: Publication | null }> {
  const db = await dbReady();
  const prevRow = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND (published_at < ? OR (published_at = ? AND id < ?))
       ORDER BY published_at DESC, id DESC LIMIT 1`
    )
    .get(publishedAt, publishedAt, currentId) as RawPublication | undefined;

  const nextRow = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND (published_at > ? OR (published_at = ? AND id > ?))
       ORDER BY published_at ASC, id ASC LIMIT 1`
    )
    .get(publishedAt, publishedAt, currentId) as RawPublication | undefined;

  return {
    prev: prevRow ? mapPublication(prevRow) : null,
    next: nextRow ? mapPublication(nextRow) : null,
  };
}

export async function getRelatedPublications(
  category: string,
  excludeId: number,
  limit = 3
): Promise<Publication[]> {
  const db = await dbReady();
  const rows = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND id != ?
       ORDER BY CASE WHEN category = ? THEN 0 ELSE 1 END, published_at DESC
       LIMIT ?`
    )
    .all(excludeId, category, limit) as RawPublication[];
  return rows.map(mapPublication);
}

export async function getBooks(
  opts: { includeDrafts?: boolean; limit?: number } = {}
): Promise<Book[]> {
  const db = await dbReady();
  const { includeDrafts = false, limit = 50 } = opts;
  const rows = db
    .prepare(
      includeDrafts
        ? "SELECT * FROM books ORDER BY published_at DESC, id DESC LIMIT ?"
        : "SELECT * FROM books WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT ?"
    )
    .all(limit) as RawBook[];
  return rows.map(mapBook);
}

export async function getBookBySlug(
  slug: string,
  includeDrafts = false
): Promise<Book | null> {
  const db = await dbReady();
  const decoded = decodeURIComponent(slug);
  const row = db
    .prepare(
      includeDrafts
        ? "SELECT * FROM books WHERE slug = ? LIMIT 1"
        : "SELECT * FROM books WHERE slug = ? AND status = 'published' LIMIT 1"
    )
    .get(decoded) as RawBook | undefined;
  return row ? mapBook(row) : null;
}

export async function getBookById(id: number): Promise<Book | null> {
  const db = await dbReady();
  const row = db
    .prepare("SELECT * FROM books WHERE id = ? LIMIT 1")
    .get(id) as RawBook | undefined;
  return row ? mapBook(row) : null;
}

export async function getRelatedArticlesForBook(
  bookId: number
): Promise<Publication[]> {
  const db = await dbReady();
  const rows = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published' AND book_id = ?
       ORDER BY published_at DESC`
    )
    .all(bookId) as RawPublication[];
  return rows.map(mapPublication);
}

export async function getAdminStats() {
  const db = await dbReady();
  const totalPubs = Number(
    (db.prepare("SELECT COUNT(*) as c FROM publications").get() as { c: number }).c
  );
  const publishedPubs = Number(
    (
      db
        .prepare("SELECT COUNT(*) as c FROM publications WHERE status = 'published'")
        .get() as { c: number }
    ).c
  );
  const draftPubs = Number(
    (
      db
        .prepare("SELECT COUNT(*) as c FROM publications WHERE status = 'draft'")
        .get() as { c: number }
    ).c
  );
  const featuredPubs = Number(
    (
      db
        .prepare("SELECT COUNT(*) as c FROM publications WHERE featured = 1")
        .get() as { c: number }
    ).c
  );
  const totalBooks = Number(
    (db.prepare("SELECT COUNT(*) as c FROM books").get() as { c: number }).c
  );
  const totalResearch = Number(
    (
      db
        .prepare("SELECT COUNT(*) as c FROM publications WHERE category = 'research'")
        .get() as { c: number }
    ).c
  );
  const subscribers = Number(
    (db.prepare("SELECT COUNT(*) as c FROM subscribers").get() as { c: number }).c
  );

  return {
    totalPubs,
    publishedPubs,
    draftPubs,
    featuredPubs,
    totalBooks,
    totalResearch,
    subscribers,
  };
}

export async function searchAllPublic(query: string): Promise<{
  publications: Publication[];
  books: Book[];
}> {
  const db = await dbReady();
  const q = `%${query.trim()}%`;
  if (!query.trim()) return { publications: [], books: [] };

  const pubs = db
    .prepare(
      `SELECT * FROM publications
       WHERE status = 'published'
         AND (title LIKE ? OR excerpt LIKE ? OR tags_json LIKE ? OR author_name LIKE ?)
       ORDER BY published_at DESC LIMIT 12`
    )
    .all(q, q, q, q) as RawPublication[];

  const books = db
    .prepare(
      `SELECT * FROM books
       WHERE status = 'published'
         AND (title LIKE ? OR short_description LIKE ? OR author LIKE ?)
       ORDER BY published_at DESC LIMIT 6`
    )
    .all(q, q, q) as RawBook[];

  return {
    publications: pubs.map(mapPublication),
    books: books.map(mapBook),
  };
}
