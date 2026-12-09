import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Search, SlidersHorizontal, ArrowLeft, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { BookCard } from "@/components/BookCard";
import { PageSkeleton } from "@/components/PageSkeleton";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { toArabicDigits } from "@/lib/format";
import { getBooks, getScholarProfile, queryPublications } from "@/lib/queries";

export const metadata: Metadata = {
  title: "الأرشيف الرقمي",
  description:
    "تصفح الأرشيف الكامل للمقالات والكتب والمقالات الفكرية والشعر والبحوث والدراسات والمنشورات.",
};

async function ArchiveContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const params = await searchParams;
  const category =
    typeof params.category === "string" ? params.category : "all";
  const search = typeof params.q === "string" ? params.q : "";
  const sort = params.sort === "oldest" ? "oldest" : "newest";
  const featuredOnly = params.featured === "1";
  const page = Math.max(
    1,
    Number(typeof params.page === "string" ? params.page : "1") || 1
  );

  const profile = await getScholarProfile();
  const isBooksCategory = category === "books";

  const pubResults = isBooksCategory
    ? { items: [], total: 0, totalPages: 1, page: 1 }
    : await queryPublications({
        category,
        search,
        sort,
        featuredOnly,
        page,
        pageSize: 9,
      });

  const allBooks = isBooksCategory
    ? (await getBooks({ limit: 50 })).filter((b) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return (
          b.title.toLowerCase().includes(q) ||
          b.shortDescription.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q)
        );
      })
    : [];

  const buildUrl = (overrides: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const merged: Record<string, string | undefined> = {
      category: category === "all" ? undefined : category,
      q: search || undefined,
      sort: sort === "oldest" ? "oldest" : undefined,
      featured: featuredOnly ? "1" : undefined,
      page: undefined,
      ...overrides,
    };
    Object.entries(merged).forEach(([k, v]) => {
      if (v) next.set(k, v);
    });
    const qs = next.toString();
    return qs ? `/archive?${qs}` : "/archive";
  };

  return (
    <PublicShell profile={profile}>
      <div className="space-y-7 animate-editorial">
        {/* Archive Header */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-9 text-center space-y-3">
          <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
            السجل المعرفي الشامل
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
            الأرشيف الرقمي
          </h1>
          <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
            {category === "all"
              ? "استعرض كافة المقالات الفكرية، البحوث والدراسات، القصائد، الكتب، والمنشورات مرتبةً ومفهرسة."
              : getCategoryLabel(category)}
          </p>
        </section>

        {/* Search & Filter Toolbar */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-6 space-y-5">
          {/* Categories Row */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildUrl({ category: undefined, page: undefined })}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                category === "all"
                  ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                  : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
              }`}
            >
              جميع الأقسام
            </Link>

            {CATEGORIES.map((cat) => {
              const active = category === cat.slug;
              return (
                <Link
                  key={cat.slug}
                  href={buildUrl({ category: cat.slug, page: undefined })}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                    active
                      ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                      : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>

          {/* Search Form + Sort + Featured Controls */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-4 border-t border-[#D9C9B5]">
            <form
              action="/archive"
              method="GET"
              className="flex-1 flex items-center gap-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 focus-within:border-[#B51F28]"
            >
              {category !== "all" && (
                <input type="hidden" name="category" value={category} />
              )}
              {sort === "oldest" && (
                <input type="hidden" name="sort" value="oldest" />
              )}
              {featuredOnly && <input type="hidden" name="featured" value="1" />}
              <Search className="w-4 h-4 text-[#B51F28] shrink-0" />
              <input
                type="search"
                name="q"
                defaultValue={search}
                placeholder="ابحث بالعنوان أو الكلمات المفتاحية..."
                className="w-full bg-transparent text-sm text-[#24211E] placeholder:text-[#8E8174] focus:outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#B51F28] text-[#F8EBDD] text-xs font-bold shrink-0 hover:bg-[#96171F] transition-colors"
              >
                بحث
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 text-[#6A5F55] ml-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>الترتيب:</span>
              </span>

              <Link
                href={buildUrl({ sort: undefined, page: undefined })}
                className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                  sort === "newest"
                    ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                    : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                }`}
              >
                الأحدث أولاً
              </Link>

              <Link
                href={buildUrl({ sort: "oldest", page: undefined })}
                className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                  sort === "oldest"
                    ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                    : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                }`}
              >
                الأقدم أولاً
              </Link>

              {!isBooksCategory && (
                <Link
                  href={buildUrl({
                    featured: featuredOnly ? undefined : "1",
                    page: undefined,
                  })}
                  className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                    featuredOnly
                      ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                      : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                  }`}
                >
                  المختارات فقط
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Results Grid */}
        {isBooksCategory ? (
          <section className="space-y-4">
            <p className="text-xs text-[#6A5F55]">
              عدد الكتب المعروضة: {toArabicDigits(allBooks.length)}
            </p>
            {allBooks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center text-sm text-[#6A5F55]">
                لا توجد كتب مطابقة لبحثك حالياً.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {allBooks.map((book) => (
                  <BookCard key={book.id} book={book} />
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-6">
            <div className="flex items-center justify-between text-xs text-[#6A5F55]">
              <span>
                إجمالي النتائج: {toArabicDigits(pubResults.total)} مادة أرشيفية
              </span>
              {search && (
                <Link
                  href="/archive"
                  className="text-[#B51F28] font-bold hover:underline"
                >
                  إلغاء التصفية
                </Link>
              )}
            </div>

            {pubResults.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center space-y-3">
                <p className="text-base font-bold text-[#24211E]">
                  لم نعثر على مواد مطابقة
                </p>
                <p className="text-sm text-[#6A5F55]">
                  جرّب البحث بكلمات أخرى أو استعرض جميع أقسام الأرشيف.
                </p>
                <Link
                  href="/archive"
                  className="inline-block px-5 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold"
                >
                  العودة إلى كامل الأرشيف
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {pubResults.items.map((item) => (
                  <ArticleCard key={item.id} item={item} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pubResults.totalPages > 1 && (
              <nav
                aria-label="ترقيم الصفحات"
                className="flex items-center justify-center gap-2 pt-4"
              >
                {pubResults.page > 1 && (
                  <Link
                    href={buildUrl({ page: String(pubResults.page - 1) })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28]"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>السابق</span>
                  </Link>
                )}

                {Array.from({ length: pubResults.totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <Link
                      key={p}
                      href={buildUrl({ page: String(p) })}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors ${
                        p === pubResults.page
                          ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                          : "bg-[#FBF3EA] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                      }`}
                    >
                      {toArabicDigits(p)}
                    </Link>
                  )
                )}

                {pubResults.page < pubResults.totalPages && (
                  <Link
                    href={buildUrl({ page: String(pubResults.page + 1) })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28]"
                  >
                    <span>التالي</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                )}
              </nav>
            )}
          </section>
        )}
      </div>
    </PublicShell>
  );
}

export default function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArchiveContent searchParams={searchParams} />
    </Suspense>
  );
}
