export type CategorySlug =
  | "articles"
  | "essays"
  | "research"
  | "poetry"
  | "reviews"
  | "publications"
  | "books";

export interface CategoryMeta {
  slug: CategorySlug;
  label: string;
  description: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: "articles",
    label: "المقالات",
    description: "مقالات ثقافية وفكرية تتناول قضايا الأدب والفكر والمعرفة.",
  },
  {
    slug: "essays",
    label: "المقالات الفكرية",
    description: "تأملات ومطولات فكرية في الحضارة والتراث والوعي الإنساني.",
  },
  {
    slug: "research",
    label: "البحوث والدراسات",
    description: "دراسات أكاديمية وبحوث محكمة في اللغة والتراث والتاريخ.",
  },
  {
    slug: "poetry",
    label: "الشعر",
    description: "قصائد ومقطوعات شعرية موزونة ومشطورة في الوجدان والحكمة.",
  },
  {
    slug: "reviews",
    label: "المراجعات",
    description: "قراءات نقدية ومراجعات تحليلية للكتب والإصدارات الفكرية.",
  },
  {
    slug: "publications",
    label: "المنشورات",
    description: "إصدارات دورية وملفات خاصة ومقدمات علمية ومختارات أرشيفية.",
  },
  {
    slug: "books",
    label: "المؤلفات",
    description: "الكتب المطبوعة والمخطوطات المحققة في مكتبة الإرشاد.",
  },
];

export const ARCHIVE_CATEGORIES = CATEGORIES.filter((c) => c.slug !== "books");

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
) as Record<CategorySlug, CategoryMeta>;

export function getCategoryLabel(slug: string): string {
  return CATEGORY_MAP[slug as CategorySlug]?.label ?? "المقالات";
}

export function isValidCategory(slug: string): slug is CategorySlug {
  return slug in CATEGORY_MAP;
}
