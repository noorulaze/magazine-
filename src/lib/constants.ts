export type CategorySlug =
  | "articles"
  | "books"
  | "essays"
  | "poetry"
  | "research"
  | "publications";

export interface CategoryMeta {
  slug: CategorySlug;
  label: string;
  description: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    slug: "articles",
    label: "المقالات",
    description: "مقالات فكرية وثقافية تتناول قضايا الأدب والفكر والمعرفة المعاصرة.",
  },
  {
    slug: "books",
    label: "الكتب",
    description: "المؤلفات والكتب المطبوعة والمخطوطات المحققة للأستاذ.",
  },
  {
    slug: "essays",
    label: "المقالات الفكرية",
    description: "تأملات ومطولات فكرية في الحضارة والتراث والوعي الإنساني.",
  },
  {
    slug: "poetry",
    label: "الشعر",
    description: "قصائد ومقطوعات شعرية موزونة ومشطورة في الوجدان والحكمة.",
  },
  {
    slug: "research",
    label: "البحوث والدراسات",
    description: "دراسات أكاديمية وبحوث محكمة في اللغة والعلوم الشرعية والتاريخ.",
  },
  {
    slug: "publications",
    label: "المنشورات",
    description: "إصدارات دورية وملفات خاصة ومقدمات علمية ومختارات أرشيفية.",
  },
];

export const CATEGORY_MAP: Record<CategorySlug, CategoryMeta> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c])
) as Record<CategorySlug, CategoryMeta>;

export function getCategoryLabel(slug: string): string {
  return CATEGORY_MAP[slug as CategorySlug]?.label ?? "المقالات";
}

export function isValidCategory(slug: string): slug is CategorySlug {
  return slug in CATEGORY_MAP;
}
