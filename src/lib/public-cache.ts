import { cache } from "react";
import { cacheLife, cacheTag, revalidateTag } from "next/cache";
import {
  getAdjacentPublications,
  getBookById,
  getBooks,
  getBookBySlug,
  getHeroPublications,
  getPublicationBySlug,
  getRelatedArticlesForBook,
  getRelatedPublications,
  getScholarProfile,
  getTopicalRelatedPublicationsForBook,
  queryPublications,
} from "./queries";

export const PUBLIC_ARCHIVE_TAG = "public-archive";

export function invalidatePublicArchiveCache(): void {
  try {
    revalidateTag(PUBLIC_ARCHIVE_TAG, { expire: 0 });
  } catch {
    // Ignore when called outside Next request lifecycle
  }
}

export const getCachedScholarProfile = cache(async () => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);
  return getScholarProfile();
});

export const getCachedHomeData = cache(async () => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);

  const [featuredItems, latestRes, booksList] = await Promise.all([
    getHeroPublications(5),
    queryPublications({
      status: "published",
      page: 1,
      pageSize: 10,
      summaryOnly: true,
    }),
    getBooks({ includeDrafts: false, limit: 8 }),
  ]);

  return {
    featuredItems,
    latestItems: latestRes.items,
    totalPublications: latestRes.total,
    booksList,
  };
});

export const getCachedArchiveData = cache(async () => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);

  const [pubsRes, books] = await Promise.all([
    queryPublications({
      status: "published",
      page: 1,
      pageSize: 100,
      summaryOnly: true,
    }),
    getBooks({ includeDrafts: false, limit: 100 }),
  ]);

  return {
    publications: pubsRes.items,
    books,
  };
});

export const getCachedBooksList = cache(async (limit = 100) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);
  return getBooks({ includeDrafts: false, limit });
});

export const getCachedBookBySlug = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);
  return getBookBySlug(slug);
});

export const getCachedBookDetailData = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);

  const decoded = decodeURIComponent(slug);
  const book = await getBookBySlug(decoded);
  if (!book) return null;

  const [allBooks, bookContents] = await Promise.all([
    getBooks({ includeDrafts: false, limit: 100 }),
    getRelatedArticlesForBook(book.id),
  ]);

  const foundIndex = allBooks.findIndex((b) => b.id === book.id);
  const bookIndex = foundIndex >= 0 ? foundIndex : 0;
  const contentIds = bookContents.map((item) => item.id);
  const topicalRelated = await getTopicalRelatedPublicationsForBook(
    book,
    contentIds,
    3
  );

  return {
    book,
    bookIndex,
    bookContents,
    topicalRelated,
  };
});

export const getCachedPublicationBySlug = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);
  return getPublicationBySlug(slug);
});

export const getCachedArticleDetailData = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");
  cacheTag(PUBLIC_ARCHIVE_TAG);

  const decoded = decodeURIComponent(slug);
  const article = await getPublicationBySlug(decoded);
  if (!article) return null;

  const [adjacent, related, linkedBook] = await Promise.all([
    getAdjacentPublications(article.publishedAt, article.id),
    getRelatedPublications(article.category, article.id, 3),
    article.bookId ? getBookById(article.bookId) : Promise.resolve(null),
  ]);

  const safeBook =
    linkedBook && linkedBook.status === "published" ? linkedBook : null;

  return {
    article,
    adjacent,
    related,
    safeBook,
  };
});
