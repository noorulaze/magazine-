import {
  dbAll,
  dbGet,
  dbRun,
  isVercelWithoutPersistentDb,
} from "./db";
import { ensureSeeded } from "./seed";
import { MOCK_BOOKS, MOCK_PROFILE, MOCK_PUBLICATIONS } from "./mock-data";
import { resolvePublicCategorySlug, type CategorySlug, type LegacyCategorySlug } from "./constants";
import type {
  AdminStats,
  Book,
  NotificationCampaign,
  Publication,
  ScholarMilestone,
  ScholarProfile,
  Subscriber,
  SubscriberCounts,
} from "./types";

const PUBLICATION_SUMMARY_COLS = `id, title, slug, category, excerpt, '' AS content_html, cover_image, author_name, tags_json, status, featured, hero_featured, reading_minutes, book_id, published_at, notification_sent_at, notification_count, created_at, updated_at`;

async function dbReady() {
  await ensureSeeded();
}

interface RawPublication {
  id: number | string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  content_html: string;
  cover_image: string;
  author_name: string;
  tags_json: string;
  status: string;
  featured: number | string;
  hero_featured: number | string;
  reading_minutes: number | string;
  book_id: number | string | null;
  published_at: string;
  notification_sent_at: string | null;
  notification_count: number | string;
  created_at: string;
  updated_at: string;
}

interface RawBook {
  id: number | string;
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
  featured: number | string;
  status: string;
  published_at: string;
  notification_sent_at: string | null;
  notification_count: number | string;
  created_at: string;
  updated_at: string;
}

interface RawScholarProfile {
  id: number | string;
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

interface RawSubscriber {
  id: number | string;
  email: string;
  status: string;
  unsubscribe_token: string;
  subscribed_at: string;
  unsubscribed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawNotificationCampaign {
  id: number | string;
  item_type: string;
  item_id: number | string;
  item_title: string;
  item_slug: string;
  category: string;
  provider: string;
  status: string;
  total_recipients: number | string;
  sent_count: number | string;
  failed_count: number | string;
  error_summary: string;
  created_at: string;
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
    category: row.category as CategorySlug | LegacyCategorySlug,
    excerpt: row.excerpt,
    contentHtml: row.content_html,
    coverImage: row.cover_image,
    authorName: row.author_name,
    tags,
    status: row.status as "draft" | "published",
    featured: Boolean(Number(row.featured)),
    heroFeatured: Boolean(Number(row.hero_featured)),
    readingMinutes: Number(row.reading_minutes),
    bookId:
      row.book_id !== null && row.book_id !== undefined
        ? Number(row.book_id)
        : null,
    publishedAt: row.published_at,
    notificationSentAt: row.notification_sent_at || null,
    notificationCount: Number(row.notification_count ?? 0),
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
    featured: Boolean(Number(row.featured)),
    status: row.status as "draft" | "published",
    publishedAt: row.published_at,
    notificationSentAt: row.notification_sent_at || null,
    notificationCount: Number(row.notification_count ?? 0),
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

function mapSubscriber(row: RawSubscriber): Subscriber {
  return {
    id: Number(row.id),
    email: row.email,
    status: row.status === "unsubscribed" ? "unsubscribed" : "active",
    subscribedAt: row.subscribed_at || row.created_at,
    unsubscribedAt: row.unsubscribed_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

function mapCampaign(row: RawNotificationCampaign): NotificationCampaign {
  return {
    id: Number(row.id),
    itemType: row.item_type === "book" ? "book" : "publication",
    itemId: Number(row.item_id),
    itemTitle: row.item_title,
    itemSlug: row.item_slug,
    category: row.category,
    provider: row.provider,
    status: row.status as NotificationCampaign["status"],
    totalRecipients: Number(row.total_recipients ?? 0),
    sentCount: Number(row.sent_count ?? 0),
    failedCount: Number(row.failed_count ?? 0),
    errorSummary: row.error_summary || "",
    createdAt: row.created_at,
  };
}

export async function getScholarProfile(): Promise<ScholarProfile> {
  if (isVercelWithoutPersistentDb()) return MOCK_PROFILE;
  await dbReady();
  const row = await dbGet<RawScholarProfile>(
    "SELECT * FROM scholar_profile WHERE id = 1"
  );
  return row ? mapProfile(row) : MOCK_PROFILE;
}

export async function getHeroPublications(limit = 5): Promise<Publication[]> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.filter((p) => p.heroFeatured).slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND hero_featured = 1
     ORDER BY published_at DESC, id DESC LIMIT ?`,
    [limit]
  );

  if (rows.length === 0) {
    const fallback = await dbAll<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications WHERE status = 'published'
       ORDER BY published_at DESC, id DESC LIMIT ?`,
      [limit]
    );
    return fallback.map(mapPublication);
  }
  return rows.map(mapPublication);
}

export async function getFeaturedPublications(limit = 4): Promise<Publication[]> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.filter((p) => p.featured).slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND featured = 1
     ORDER BY published_at DESC, id DESC LIMIT ?`,
    [limit]
  );
  return rows.map(mapPublication);
}

export async function getLatestPublications(limit = 4): Promise<Publication[]> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published'
     ORDER BY published_at DESC, id DESC LIMIT ?`,
    [limit]
  );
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
  summaryOnly?: boolean;
}

export async function queryPublications(
  opts: PublicationQueryOptions = {}
): Promise<{
  items: Publication[];
  total: number;
  totalPages: number;
  page: number;
}> {
  const {
    category,
    search,
    sort = "newest",
    featuredOnly = false,
    status = "published",
    page = 1,
    pageSize = 9,
    summaryOnly = false,
  } = opts;

  if (isVercelWithoutPersistentDb()) {
    let list = MOCK_PUBLICATIONS.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (category && category !== "all") {
        if (category === "articles") {
          if (resolvePublicCategorySlug(p.category) !== "articles") return false;
        } else if (p.category !== category) {
          return false;
        }
      }
      if (featuredOnly && !p.featured) return false;
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
    list = [...list].sort((a, b) =>
      sort === "oldest"
        ? a.publishedAt.localeCompare(b.publishedAt)
        : b.publishedAt.localeCompare(a.publishedAt)
    );
    const total = list.length;
    const safePageSize = Math.max(1, Math.min(100, pageSize));
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.max(1, Math.min(page, totalPages));
    const sliced = list.slice((safePage - 1) * safePageSize, safePage * safePageSize);
    return {
      items: summaryOnly ? sliced.map((p) => ({ ...p, contentHtml: "" })) : sliced,
      total,
      totalPages,
      page: safePage,
    };
  }

  await dbReady();

  const where: string[] = [];
  const params: unknown[] = [];

  if (status !== "all") {
    where.push("status = ?");
    params.push(status);
  }
  if (category && category !== "all") {
    if (category === "articles") {
      where.push("category IN ('articles', 'research', 'essays', 'publications')");
    } else {
      where.push("category = ?");
      params.push(category);
    }
  }
  if (featuredOnly) {
    where.push("featured = 1");
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    where.push(
      "(LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(tags_json) LIKE LOWER(?) OR LOWER(author_name) LIKE LOWER(?))"
    );
    params.push(q, q, q, q);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const orderBy =
    sort === "oldest"
      ? "ORDER BY published_at ASC, id ASC"
      : "ORDER BY published_at DESC, id DESC";

  const cols = summaryOnly ? PUBLICATION_SUMMARY_COLS : "*";
  const safePageSize = Math.max(1, Math.min(100, pageSize));

  const countRow = await dbGet<{ total: number | string }>(
    `SELECT COUNT(*) as total FROM publications ${whereClause}`,
    params
  );
  const total = Number(countRow?.total ?? 0);

  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const offset = (safePage - 1) * safePageSize;

  const rows = await dbAll<RawPublication>(
    `SELECT ${cols} FROM publications ${whereClause} ${orderBy} LIMIT ? OFFSET ?`,
    [...params, safePageSize, offset]
  );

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
  const decoded = decodeURIComponent(slug);
  if (isVercelWithoutPersistentDb()) {
    const found = MOCK_PUBLICATIONS.find(
      (p) => p.slug === decoded && (includeDrafts || p.status === "published")
    );
    return found ?? null;
  }
  await dbReady();
  const row = await dbGet<RawPublication>(
    includeDrafts
      ? "SELECT * FROM publications WHERE slug = ? LIMIT 1"
      : "SELECT * FROM publications WHERE slug = ? AND status = 'published' LIMIT 1",
    [decoded]
  );
  return row ? mapPublication(row) : null;
}

export async function getPublicationById(
  id: number
): Promise<Publication | null> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.find((p) => p.id === id) ?? null;
  }
  await dbReady();
  const row = await dbGet<RawPublication>(
    "SELECT * FROM publications WHERE id = ? LIMIT 1",
    [id]
  );
  return row ? mapPublication(row) : null;
}

export async function getAdjacentPublications(
  publishedAt: string,
  currentId: number
): Promise<{ prev: Publication | null; next: Publication | null }> {
  if (isVercelWithoutPersistentDb()) {
    const sorted = [...MOCK_PUBLICATIONS].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
    const idx = sorted.findIndex((p) => p.id === currentId);
    return {
      next: idx > 0 ? sorted[idx - 1] : null,
      prev: idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null,
    };
  }
  await dbReady();
  const [prevRow, nextRow] = await Promise.all([
    dbGet<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
       WHERE status = 'published' AND (published_at < ? OR (published_at = ? AND id < ?))
       ORDER BY published_at DESC, id DESC LIMIT 1`,
      [publishedAt, publishedAt, currentId]
    ),
    dbGet<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
       WHERE status = 'published' AND (published_at > ? OR (published_at = ? AND id > ?))
       ORDER BY published_at ASC, id ASC LIMIT 1`,
      [publishedAt, publishedAt, currentId]
    ),
  ]);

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
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.filter((p) => p.id !== excludeId)
      .sort((a, b) =>
        a.category === category && b.category !== category ? -1 : 0
      )
      .slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND id != ?
     ORDER BY CASE WHEN category = ? THEN 0 ELSE 1 END, published_at DESC
     LIMIT ?`,
    [excludeId, category, limit]
  );
  return rows.map(mapPublication);
}

export async function getBooks(
  opts: { includeDrafts?: boolean; limit?: number } = {}
): Promise<Book[]> {
  const { includeDrafts = false, limit = 50 } = opts;
  if (isVercelWithoutPersistentDb()) {
    return MOCK_BOOKS.filter(
      (b) => includeDrafts || b.status === "published"
    ).slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawBook>(
    includeDrafts
      ? "SELECT * FROM books ORDER BY published_at DESC, id DESC LIMIT ?"
      : "SELECT * FROM books WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT ?",
    [limit]
  );
  return rows.map(mapBook);
}

export async function getBookBySlug(
  slug: string,
  includeDrafts = false
): Promise<Book | null> {
  const decoded = decodeURIComponent(slug);
  if (isVercelWithoutPersistentDb()) {
    return (
      MOCK_BOOKS.find(
        (b) => b.slug === decoded && (includeDrafts || b.status === "published")
      ) ?? null
    );
  }
  await dbReady();
  const row = await dbGet<RawBook>(
    includeDrafts
      ? "SELECT * FROM books WHERE slug = ? LIMIT 1"
      : "SELECT * FROM books WHERE slug = ? AND status = 'published' LIMIT 1",
    [decoded]
  );
  return row ? mapBook(row) : null;
}

export async function getBookById(id: number): Promise<Book | null> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_BOOKS.find((b) => b.id === id) ?? null;
  }
  await dbReady();
  const row = await dbGet<RawBook>("SELECT * FROM books WHERE id = ? LIMIT 1", [
    id,
  ]);
  return row ? mapBook(row) : null;
}

export async function getRelatedArticlesForBook(
  bookId: number
): Promise<Publication[]> {
  if (isVercelWithoutPersistentDb()) {
    return MOCK_PUBLICATIONS.filter(
      (p) => p.bookId === bookId && p.status === "published"
    );
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND book_id = ?
     ORDER BY published_at DESC`,
    [bookId]
  );
  return rows.map(mapPublication);
}

export async function getTopicalRelatedPublicationsForBook(
  book: Book,
  excludeIds: number[],
  limit = 3
): Promise<Publication[]> {
  const excluded = new Set(excludeIds);
  const keywords = `${book.title} ${book.shortDescription}`
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);

  const scoreItem = (pub: Publication) => {
    const haystack = `${pub.title} ${pub.excerpt} ${pub.tags.join(" ")}`;
    let score = 0;
    for (const kw of keywords) {
      if (haystack.includes(kw)) score += 1;
    }
    return score;
  };

  let pool: Publication[];
  if (isVercelWithoutPersistentDb()) {
    pool = MOCK_PUBLICATIONS.filter(
      (p) => p.status === "published" && !excluded.has(p.id)
    );
  } else {
    await dbReady();
    const rows = await dbAll<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
       WHERE status = 'published'
       ORDER BY published_at DESC, id DESC
       LIMIT 40`
    );
    pool = rows.map(mapPublication).filter((p) => !excluded.has(p.id));
  }

  return [...pool]
    .sort((a, b) => {
      const diff = scoreItem(b) - scoreItem(a);
      if (diff !== 0) return diff;
      return b.publishedAt.localeCompare(a.publishedAt);
    })
    .slice(0, limit);
}

export async function getAdminStats(): Promise<AdminStats> {
  if (isVercelWithoutPersistentDb()) {
    return {
      totalPubs: MOCK_PUBLICATIONS.length,
      publishedPubs: MOCK_PUBLICATIONS.filter((p) => p.status === "published")
        .length,
      draftPubs: MOCK_PUBLICATIONS.filter((p) => p.status === "draft").length,
      featuredPubs: MOCK_PUBLICATIONS.filter((p) => p.featured).length,
      totalBooks: MOCK_BOOKS.length,
      publishedBooks: MOCK_BOOKS.filter((b) => b.status === "published").length,
      totalResearch: MOCK_PUBLICATIONS.filter(
        (p) =>
          p.category === "research" ||
          p.category === "essays" ||
          p.category === "publications"
      ).length,
      subscribers: 0,
      subscribersActive: 0,
      subscribersUnsubscribed: 0,
    };
  }
  await dbReady();

  const pubCounts = await dbGet<{
    total: number | string;
    published: number | string;
    drafts: number | string;
    featured: number | string;
    research: number | string;
  }>(
    `SELECT
      COUNT(*) as total,
      COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) as published,
      COALESCE(SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END), 0) as drafts,
      COALESCE(SUM(CASE WHEN featured = 1 THEN 1 ELSE 0 END), 0) as featured,
      COALESCE(SUM(CASE WHEN category IN ('research', 'essays', 'publications') THEN 1 ELSE 0 END), 0) as research
     FROM publications`
  );

  const bookCounts = await dbGet<{
    total: number | string;
    published: number | string;
  }>(
    `SELECT
      COUNT(*) as total,
      COALESCE(SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END), 0) as published
     FROM books`
  );

  const subCounts = await getSubscriberCounts();

  return {
    totalPubs: Number(pubCounts?.total ?? 0),
    publishedPubs: Number(pubCounts?.published ?? 0),
    draftPubs: Number(pubCounts?.drafts ?? 0),
    featuredPubs: Number(pubCounts?.featured ?? 0),
    totalBooks: Number(bookCounts?.total ?? 0),
    publishedBooks: Number(bookCounts?.published ?? 0),
    totalResearch: Number(pubCounts?.research ?? 0),
    subscribers: subCounts.total,
    subscribersActive: subCounts.active,
    subscribersUnsubscribed: subCounts.unsubscribed,
  };
}

export async function getSubscriberCounts(): Promise<SubscriberCounts> {
  if (isVercelWithoutPersistentDb()) {
    return { total: 0, active: 0, unsubscribed: 0 };
  }
  await dbReady();
  const row = await dbGet<{
    total: number | string;
    active: number | string;
    unsubscribed: number | string;
  }>(
    `SELECT
      COUNT(*) as total,
      COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as active,
      COALESCE(SUM(CASE WHEN status = 'unsubscribed' THEN 1 ELSE 0 END), 0) as unsubscribed
     FROM subscribers`
  );
  return {
    total: Number(row?.total ?? 0),
    active: Number(row?.active ?? 0),
    unsubscribed: Number(row?.unsubscribed ?? 0),
  };
}

export async function querySubscribers(
  opts: { search?: string; status?: "all" | "active" | "unsubscribed" } = {}
): Promise<{ items: Subscriber[]; counts: SubscriberCounts }> {
  if (isVercelWithoutPersistentDb()) {
    return { items: [], counts: { total: 0, active: 0, unsubscribed: 0 } };
  }
  await dbReady();

  const where: string[] = [];
  const params: unknown[] = [];

  if (opts.status && opts.status !== "all") {
    where.push("status = ?");
    params.push(opts.status);
  }
  if (opts.search && opts.search.trim()) {
    where.push("LOWER(email) LIKE LOWER(?)");
    params.push(`%${opts.search.trim()}%`);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const rows = await dbAll<RawSubscriber>(
    `SELECT * FROM subscribers ${whereClause} ORDER BY created_at DESC, id DESC LIMIT 500`,
    params
  );

  const counts = await getSubscriberCounts();
  return { items: rows.map(mapSubscriber), counts };
}

export async function getRecentSubscribers(limit = 6): Promise<Subscriber[]> {
  if (isVercelWithoutPersistentDb()) return [];
  await dbReady();
  const rows = await dbAll<RawSubscriber>(
    "SELECT * FROM subscribers ORDER BY updated_at DESC, id DESC LIMIT ?",
    [limit]
  );
  return rows.map(mapSubscriber);
}

export async function getActiveSubscribersForNotification(): Promise<
  Array<{ id: number; email: string; unsubscribeToken: string }>
> {
  if (isVercelWithoutPersistentDb()) return [];
  await dbReady();
  const rows = await dbAll<{
    id: number | string;
    email: string;
    unsubscribe_token: string;
  }>(
    "SELECT id, email, unsubscribe_token FROM subscribers WHERE status = 'active' ORDER BY id ASC"
  );
  return rows.map((r) => ({
    id: Number(r.id),
    email: r.email,
    unsubscribeToken: r.unsubscribe_token,
  }));
}

export async function deleteSubscriberById(id: number): Promise<boolean> {
  await dbReady();
  const res = await dbRun("DELETE FROM subscribers WHERE id = ?", [id]);
  return res.changes > 0;
}

export async function getNotificationCampaigns(
  limit = 30
): Promise<NotificationCampaign[]> {
  if (isVercelWithoutPersistentDb()) return [];
  await dbReady();
  const rows = await dbAll<RawNotificationCampaign>(
    "SELECT * FROM notification_campaigns ORDER BY created_at DESC, id DESC LIMIT ?",
    [limit]
  );
  return rows.map(mapCampaign);
}

export async function searchAllPublic(query: string): Promise<{
  publications: Publication[];
  books: Book[];
}> {
  const trimmed = query.trim();
  if (!trimmed) return { publications: [], books: [] };

  if (isVercelWithoutPersistentDb()) {
    const q = trimmed.toLowerCase();
    return {
      publications: MOCK_PUBLICATIONS.filter(
        (p) =>
          p.status === "published" &&
          (p.title.toLowerCase().includes(q) ||
            p.excerpt.toLowerCase().includes(q) ||
            p.authorName.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)))
      ).slice(0, 12),
      books: MOCK_BOOKS.filter(
        (b) =>
          b.status === "published" &&
          (b.title.toLowerCase().includes(q) ||
            b.shortDescription.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q))
      ).slice(0, 6),
    };
  }

  await dbReady();
  const q = `%${trimmed}%`;

  const [pubs, books] = await Promise.all([
    dbAll<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
       WHERE status = 'published'
         AND (LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(tags_json) LIKE LOWER(?) OR LOWER(author_name) LIKE LOWER(?))
       ORDER BY published_at DESC LIMIT 12`,
      [q, q, q, q]
    ),
    dbAll<RawBook>(
      `SELECT * FROM books
       WHERE status = 'published'
         AND (LOWER(title) LIKE LOWER(?) OR LOWER(short_description) LIKE LOWER(?) OR LOWER(author) LIKE LOWER(?))
       ORDER BY published_at DESC LIMIT 6`,
      [q, q, q]
    ),
  ]);

  return {
    publications: pubs.map(mapPublication),
    books: books.map(mapBook),
  };
}
