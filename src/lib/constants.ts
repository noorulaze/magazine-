export const OFFICIAL_SITE_NAME = "مجلة مليبار الرقمية";
export const OFFICIAL_SITE_URL = "https://malabarmagazine.vercel.app";
export const OFFICIAL_CONTACT_EMAIL = "malabardigitalmagazine@gmail.com";

export function resolvePublicContactEmail(stored?: string | null): string {
  const cleaned = String(stored ?? "").trim();
  if (!cleaned || cleaned.toLowerCase().endsWith("@alirshad.org")) {
    return OFFICIAL_CONTACT_EMAIL;
  }
  return cleaned;
}

export type CategorySlug =
  | "reviews"
  | "articles"
  | "poetry"
  | "stories"
  | "opinions";

export type LegacyCategorySlug = "essays" | "research" | "publications";

export interface CategoryMeta {
  slug: CategorySlug;
  label: string;
  description: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: "reviews",
    label: "مراجعات",
    description: "قراءات نقدية وعروض تحليلية للكتب والإصدارات الفكرية والأدبية.",
  },
  {
    slug: "articles",
    label: "مقالات",
    description: "مقالات ودراسات فكرية وأدبية تتناول قضايا المعرفة والتراث والوعي.",
  },
  {
    slug: "poetry",
    label: "قصائد",
    description: "قصائد ومقطوعات شعرية موزونة ومشطورة في الوجدان والحكمة.",
  },
  {
    slug: "stories",
    label: "قصص",
    description: "قصص وسرديات أدبية هادفة تستلهم القيم والتجربة الإنسانية.",
  },
  {
    slug: "opinions",
    label: "آراء",
    description: "آراء وتأملات ثقافية وفكرية حول قضايا الواقع والمعرفة.",
  },
];

export const ARCHIVE_CATEGORIES = CATEGORIES;

export const LEGACY_CATEGORY_LABELS: Record<string, string> = {
  essays: "المقالات الفكرية",
  research: "البحوث والدراسات",
  publications: "المنشورات",
  books: "المؤلفات",
};

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
) as Record<CategorySlug, CategoryMeta>;

export function isValidCategory(slug: string): slug is CategorySlug {
  return slug in CATEGORY_MAP;
}

export function isLegacyArchiveCategory(slug: string): boolean {
  return slug === "essays" || slug === "research" || slug === "publications";
}

/**
 * Resolves any stored slug (including legacy unmapped categories) into one
 * of the five active public categories so public badges and filters agree.
 */
export function resolvePublicCategorySlug(slug: string): CategorySlug {
  if (isValidCategory(slug)) return slug;
  return "articles";
}

export function getCategoryLabel(slug: string): string {
  return CATEGORY_MAP[resolvePublicCategorySlug(slug)].label;
}

export function getLegacyCategoryAdminLabel(slug: string): string {
  return LEGACY_CATEGORY_LABELS[slug] ?? getCategoryLabel(slug);
}
