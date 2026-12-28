import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { OFFICIAL_SITE_URL } from "@/lib/constants";
import { getCachedArchiveData } from "@/lib/public-cache";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${OFFICIAL_SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${OFFICIAL_SITE_URL}/archive`, changeFrequency: "daily", priority: 0.9 },
    { url: `${OFFICIAL_SITE_URL}/books`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${OFFICIAL_SITE_URL}/about`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${OFFICIAL_SITE_URL}/subscribe`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${OFFICIAL_SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${OFFICIAL_SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${OFFICIAL_SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  try {
    const { publications, books } = await getCachedArchiveData();

    const publicationEntries: MetadataRoute.Sitemap = publications.map((pub) => ({
      url: `${OFFICIAL_SITE_URL}/articles/${encodeURIComponent(pub.slug)}`,
      lastModified: pub.updatedAt || pub.publishedAt || undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    const bookEntries: MetadataRoute.Sitemap = books.map((book) => ({
      url: `${OFFICIAL_SITE_URL}/books/${encodeURIComponent(book.slug)}`,
      lastModified: book.updatedAt || book.publishedAt || undefined,
      changeFrequency: "monthly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...publicationEntries, ...bookEntries];
  } catch {
    return staticRoutes;
  }
}
