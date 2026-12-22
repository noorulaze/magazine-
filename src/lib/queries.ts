import {
  assertDatabaseReadable,
  dbAll,
  dbGet,
  dbInsert,
  dbRun,
  isPreviewReadOnlyDemoMode,
  PersistenceUnavailableError,
} from "./db";
import { MOCK_BOOKS, MOCK_PROFILE, MOCK_PUBLICATIONS } from "./mock-data";
import type { CategorySlug, LegacyCategorySlug } from "./constants";
import type {
  AdminStats,
  Book,
  ContactMessage,
  ContactMessageCounts,
  ContactMessageStatus,
  NotificationCampaign,
  Publication,
  ScholarMilestone,
  ScholarProfile,
  Subscriber,
  SubscriberCounts,
} from "./types";

const PUBLICATION_SUMMARY_COLS = `id, title, slug, category, excerpt, '' AS content_html, cover_image, author_name, tags_json, status, featured, hero_featured, reading_minutes, book_id, published_at, notification_sent_at, notification_count, created_at, updated_at`;

async function dbReady() {
  assertDatabaseReadable();
}

function parseJsonArray<T = string>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseBool(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  if (typeof raw === "number") return raw !== 0;
  if (typeof raw === "string") return raw === "true" || raw === "1" || raw === "t";
  return Boolean(raw);
}

function formatIsoTimestamp(raw: unknown): string {
  if (raw instanceof Date) return raw.toISOString();
  return String(raw ?? "");
}

function formatNullableIsoTimestamp(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  if (raw instanceof Date) return raw.toISOString();
  return String(raw);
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
  featured: number | boolean | string;
  hero_featured: number | boolean | string;
  reading_minutes: number | string;
  book_id: number | string | null;
  published_at: string;
  notification_sent_at: Date | string | null;
  notification_count: number | string;
  created_at: Date | string;
  updated_at: Date | string;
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
  toc_json: unknown;
  featured: number | boolean | string;
  status: string;
  published_at: string;
  notification_sent_at: Date | string | null;
  notification_count: number | string;
  created_at: Date | string;
  updated_at: Date | string;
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
  milestones_json: unknown;
  social_x: string;
  social_instagram: string;
  social_facebook: string;
  social_telegram: string;
  contact_email: string;
  updated_at: Date | string;
}

interface RawSubscriber {
  id: number | string;
  email: string;
  status: string;
  unsubscribe_token: string;
  subscribed_at: Date | string;
  unsubscribed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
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
  created_at: Date | string;
}

function mapPublication(row: RawPublication): Publication {
  const tags = parseJsonArray<string>(row.tags_json).map(String);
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
    featured: parseBool(row.featured),
    heroFeatured: parseBool(row.hero_featured),
    readingMinutes: Number(row.reading_minutes),
    bookId:
      row.book_id !== null && row.book_id !== undefined
        ? Number(row.book_id)
        : null,
    publishedAt: row.published_at,
    notificationSentAt: formatNullableIsoTimestamp(row.notification_sent_at),
    notificationCount: Number(row.notification_count ?? 0),
    createdAt: formatIsoTimestamp(row.created_at),
    updatedAt: formatIsoTimestamp(row.updated_at),
  };
}

function mapBook(row: RawBook): Book {
  const toc = parseJsonArray<string>(row.toc_json).map(String);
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
    featured: parseBool(row.featured),
    status: row.status as "draft" | "published",
    publishedAt: row.published_at,
    notificationSentAt: formatNullableIsoTimestamp(row.notification_sent_at),
    notificationCount: Number(row.notification_count ?? 0),
    createdAt: formatIsoTimestamp(row.created_at),
    updatedAt: formatIsoTimestamp(row.updated_at),
  };
}

function mapProfile(row: RawScholarProfile): ScholarProfile {
  const milestones = parseJsonArray<ScholarMilestone>(row.milestones_json);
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
    updatedAt: formatIsoTimestamp(row.updated_at),
  };
}

function mapSubscriber(row: RawSubscriber): Subscriber {
  return {
    id: Number(row.id),
    email: row.email,
    status: row.status === "unsubscribed" ? "unsubscribed" : "active",
    subscribedAt: formatIsoTimestamp(row.subscribed_at || row.created_at),
    unsubscribedAt: formatNullableIsoTimestamp(row.unsubscribed_at),
    createdAt: formatIsoTimestamp(row.created_at),
    updatedAt: formatIsoTimestamp(row.updated_at || row.created_at),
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
    createdAt: formatIsoTimestamp(row.created_at),
  };
}

export async function getScholarProfile(): Promise<ScholarProfile> {
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_PROFILE;
  }
  await dbReady();
  const row = await dbGet<RawScholarProfile>(
    "SELECT * FROM scholar_profile WHERE id = 1"
  );
  if (!row) {
    throw new PersistenceUnavailableError(
      "بيانات الملف التعريفي غير متوفرة في قاعدة البيانات."
    );
  }
  return mapProfile(row);
}

export async function getHeroPublications(limit = 5): Promise<Publication[]> {
  if (isPreviewReadOnlyDemoMode()) {
    const published = MOCK_PUBLICATIONS.filter((p) => p.status === "published").sort(
      (a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id
    );
    const heroes = published.filter((p) => p.heroFeatured);
    return (heroes.length > 0 ? heroes : published).slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND hero_featured = TRUE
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
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_PUBLICATIONS.filter((p) => p.status === "published" && p.featured)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id)
      .slice(0, limit);
  }
  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published' AND featured = TRUE
     ORDER BY published_at DESC, id DESC LIMIT ?`,
    [limit]
  );
  return rows.map(mapPublication);
}

export async function getLatestPublications(limit = 4): Promise<Publication[]> {
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_PUBLICATIONS.filter((p) => p.status === "published")
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id)
      .slice(0, limit);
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

  if (isPreviewReadOnlyDemoMode()) {
    const filtered = MOCK_PUBLICATIONS.filter((p) => {
      if (status !== "all" && p.status !== status) return false;
      if (category && category !== "all") {
        if (category === "articles") {
          if (!["articles", "research", "essays", "publications"].includes(p.category)) {
            return false;
          }
        } else if (p.category !== category) {
          return false;
        }
      }
      if (featuredOnly && !p.featured) return false;
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    }).sort((a, b) =>
      sort === "oldest"
        ? a.publishedAt.localeCompare(b.publishedAt) || a.id - b.id
        : b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id
    );
    const safePageSize = Math.max(1, Math.min(100, pageSize));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.max(1, Math.min(page, totalPages));
    const offset = (safePage - 1) * safePageSize;
    return {
      items: filtered.slice(offset, offset + safePageSize),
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
    where.push("featured = TRUE");
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    where.push(
      "(LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(CAST(tags_json AS TEXT)) LIKE LOWER(?) OR LOWER(author_name) LIKE LOWER(?))"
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
  if (isPreviewReadOnlyDemoMode()) {
    return (
      MOCK_PUBLICATIONS.find(
        (p) => p.slug === decoded && (includeDrafts || p.status === "published")
      ) ?? null
    );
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
  if (isPreviewReadOnlyDemoMode()) {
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
  if (isPreviewReadOnlyDemoMode()) {
    const published = MOCK_PUBLICATIONS.filter((p) => p.status === "published");
    const prev =
      published
        .filter(
          (p) =>
            p.publishedAt < publishedAt ||
            (p.publishedAt === publishedAt && p.id < currentId)
        )
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id)[0] ??
      null;
    const next =
      published
        .filter(
          (p) =>
            p.publishedAt > publishedAt ||
            (p.publishedAt === publishedAt && p.id > currentId)
        )
        .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt) || a.id - b.id)[0] ??
      null;
    return { prev, next };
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
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_PUBLICATIONS.filter((p) => p.status === "published" && p.id !== excludeId)
      .sort((a, b) => {
        const ca = a.category === category ? 0 : 1;
        const cb = b.category === category ? 0 : 1;
        return ca - cb || b.publishedAt.localeCompare(a.publishedAt);
      })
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
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_BOOKS.filter((b) => includeDrafts || b.status === "published")
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || b.id - a.id)
      .slice(0, limit);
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
  if (isPreviewReadOnlyDemoMode()) {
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
  if (isPreviewReadOnlyDemoMode()) {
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
  if (isPreviewReadOnlyDemoMode()) {
    return MOCK_PUBLICATIONS.filter(
      (p) => p.status === "published" && p.bookId === bookId
    ).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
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

  if (isPreviewReadOnlyDemoMode()) {
    const pool = MOCK_PUBLICATIONS.filter(
      (p) => p.status === "published" && !excluded.has(p.id)
    );
    return [...pool]
      .sort((a, b) => {
        const diff = scoreItem(b) - scoreItem(a);
        if (diff !== 0) return diff;
        return b.publishedAt.localeCompare(a.publishedAt);
      })
      .slice(0, limit);
  }

  await dbReady();
  const rows = await dbAll<RawPublication>(
    `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
     WHERE status = 'published'
     ORDER BY published_at DESC, id DESC
     LIMIT 40`
  );
  const pool = rows.map(mapPublication).filter((p) => !excluded.has(p.id));

  return [...pool]
    .sort((a, b) => {
      const diff = scoreItem(b) - scoreItem(a);
      if (diff !== 0) return diff;
      return b.publishedAt.localeCompare(a.publishedAt);
    })
    .slice(0, limit);
}

export async function getAdminStats(): Promise<AdminStats> {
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
      COALESCE(SUM(CASE WHEN featured THEN 1 ELSE 0 END), 0) as featured,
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

  const [subCounts, contactRes] = await Promise.all([
    getSubscriberCounts(),
    getContactMessageCounts(),
  ]);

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
    contactMessagesTotal: contactRes.counts.total,
    contactMessagesNew: contactRes.counts.newCount,
  };
}

export async function getSubscriberCounts(): Promise<SubscriberCounts> {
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

  if (isPreviewReadOnlyDemoMode()) {
    const q = trimmed.toLowerCase();
    return {
      publications: MOCK_PUBLICATIONS.filter(
        (p) =>
          p.status === "published" &&
          (p.title.toLowerCase().includes(q) ||
            p.excerpt.toLowerCase().includes(q) ||
            p.authorName.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q)))
      )
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 12),
      books: MOCK_BOOKS.filter(
        (b) =>
          b.status === "published" &&
          (b.title.toLowerCase().includes(q) ||
            b.shortDescription.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q))
      )
        .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
        .slice(0, 6),
    };
  }

  await dbReady();
  const q = `%${trimmed}%`;

  const [pubs, books] = await Promise.all([
    dbAll<RawPublication>(
      `SELECT ${PUBLICATION_SUMMARY_COLS} FROM publications
       WHERE status = 'published'
         AND (LOWER(title) LIKE LOWER(?) OR LOWER(excerpt) LIKE LOWER(?) OR LOWER(CAST(tags_json AS TEXT)) LIKE LOWER(?) OR LOWER(author_name) LIKE LOWER(?))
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

interface RawContactMessage {
  id: number | string;
  sender_name: string;
  sender_email: string;
  subject: string;
  message: string;
  status: string;
  admin_note: string;
  created_at: Date | string;
  updated_at: Date | string;
}

export class ContactTableNotReadyError extends Error {
  constructor(
    message = "جدول رسائل التواصل (contact_messages) لم يُفعّل على قاعدة البيانات المستضافة بعد."
  ) {
    super(message);
    this.name = "ContactTableNotReadyError";
  }
}

function isMissingContactTableError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  const msg = String((err as { message?: string } | null)?.message || "").toLowerCase();
  return (
    code === "42P01" ||
    msg.includes("contact_messages") &&
      (msg.includes("does not exist") || msg.includes("no such table"))
  );
}

function mapContactMessage(row: RawContactMessage): ContactMessage {
  const status: ContactMessageStatus =
    row.status === "read" || row.status === "archived" ? row.status : "new";
  return {
    id: Number(row.id),
    senderName: row.sender_name,
    senderEmail: row.sender_email,
    subject: row.subject || "",
    message: row.message,
    status,
    adminNote: row.admin_note || "",
    createdAt: formatIsoTimestamp(row.created_at),
    updatedAt: formatIsoTimestamp(row.updated_at || row.created_at),
  };
}

export async function getContactMessageCounts(): Promise<{
  counts: ContactMessageCounts;
  tableReady: boolean;
}> {
  await dbReady();
  try {
    const row = await dbGet<{
      total: number | string;
      new_count: number | string;
      read_count: number | string;
      archived_count: number | string;
    }>(
      `SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), 0) AS new_count,
        COALESCE(SUM(CASE WHEN status = 'read' THEN 1 ELSE 0 END), 0) AS read_count,
        COALESCE(SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END), 0) AS archived_count
       FROM contact_messages`
    );
    return {
      tableReady: true,
      counts: {
        total: Number(row?.total ?? 0),
        newCount: Number(row?.new_count ?? 0),
        readCount: Number(row?.read_count ?? 0),
        archivedCount: Number(row?.archived_count ?? 0),
      },
    };
  } catch (err) {
    if (isMissingContactTableError(err)) {
      return {
        tableReady: false,
        counts: { total: 0, newCount: 0, readCount: 0, archivedCount: 0 },
      };
    }
    throw err;
  }
}

export async function queryContactMessages(
  opts: { status?: "all" | ContactMessageStatus; search?: string } = {}
): Promise<{
  items: ContactMessage[];
  counts: ContactMessageCounts;
  tableReady: boolean;
}> {
  await dbReady();
  const where: string[] = [];
  const params: unknown[] = [];

  if (opts.status && opts.status !== "all") {
    where.push("status = ?");
    params.push(opts.status);
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim()}%`;
    where.push(
      "(LOWER(sender_name) LIKE LOWER(?) OR LOWER(sender_email) LIKE LOWER(?) OR LOWER(subject) LIKE LOWER(?) OR LOWER(message) LIKE LOWER(?))"
    );
    params.push(q, q, q, q);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  try {
    const rows = await dbAll<RawContactMessage>(
      `SELECT id, sender_name, sender_email, subject, message, status, admin_note, created_at, updated_at
       FROM contact_messages ${whereClause}
       ORDER BY created_at DESC, id DESC LIMIT 250`,
      params
    );
    const { counts } = await getContactMessageCounts();
    return {
      tableReady: true,
      items: rows.map(mapContactMessage),
      counts,
    };
  } catch (err) {
    if (isMissingContactTableError(err)) {
      return {
        tableReady: false,
        items: [],
        counts: { total: 0, newCount: 0, readCount: 0, archivedCount: 0 },
      };
    }
    throw err;
  }
}

export async function insertContactMessage(input: {
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  ipAddress: string;
}): Promise<number> {
  await dbReady();
  const now = new Date().toISOString();
  try {
    const inserted = await dbInsert(
      `INSERT INTO contact_messages (
        sender_name, sender_email, subject, message, status, admin_note, ip_address, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'new', '', ?, ?, ?)`,
      [
        input.senderName,
        input.senderEmail,
        input.subject,
        input.message,
        input.ipAddress,
        now,
        now,
      ]
    );
    return inserted.lastInsertId;
  } catch (err) {
    if (isMissingContactTableError(err)) {
      throw new ContactTableNotReadyError();
    }
    throw err;
  }
}

export async function updateContactMessageById(
  id: number,
  updates: { status?: ContactMessageStatus; adminNote?: string }
): Promise<ContactMessage | null> {
  await dbReady();
  try {
    const existing = await dbGet<RawContactMessage>(
      "SELECT id, sender_name, sender_email, subject, message, status, admin_note, created_at, updated_at FROM contact_messages WHERE id = ? LIMIT 1",
      [id]
    );
    if (!existing) return null;

    const nextStatus = updates.status ?? (existing.status as ContactMessageStatus);
    const nextNote =
      updates.adminNote !== undefined ? updates.adminNote : existing.admin_note;
    const now = new Date().toISOString();

    await dbRun(
      "UPDATE contact_messages SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?",
      [nextStatus, nextNote, now, id]
    );

    return mapContactMessage({
      ...existing,
      status: nextStatus,
      admin_note: nextNote,
      updated_at: now,
    });
  } catch (err) {
    if (isMissingContactTableError(err)) {
      throw new ContactTableNotReadyError();
    }
    throw err;
  }
}

export async function deleteContactMessageById(id: number): Promise<boolean> {
  await dbReady();
  try {
    const res = await dbRun("DELETE FROM contact_messages WHERE id = ?", [id]);
    return res.changes > 0;
  } catch (err) {
    if (isMissingContactTableError(err)) {
      throw new ContactTableNotReadyError();
    }
    throw err;
  }
}
