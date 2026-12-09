"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, ArrowLeft, ArrowRight } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BookCard } from "@/components/BookCard";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { toArabicDigits } from "@/lib/format";
import type { Book, Publication } from "@/lib/types";

interface ArchiveExplorerProps {
  publications: Publication[];
  books?: Book[];
  initialCategory?: string;
  initialFeatured?: boolean;
  initialQuery?: string;
  allowedCategories?: string[];
  showBooksCategory?: boolean;
  pageSize?: number;
}

export function ArchiveExplorer({
  publications,
  books = [],
  initialCategory = "all",
  initialFeatured = false,
  initialQuery = "",
  allowedCategories,
  showBooksCategory = true,
  pageSize = 6,
}: ArchiveExplorerProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");
  const urlQuery = searchParams.get("q");
  const urlFeatured = searchParams.get("featured");

  const [category, setCategory] = useState<string>(urlCategory || initialCategory);
  const [search, setSearch] = useState<string>(urlQuery ?? initialQuery);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(
    urlFeatured === "1" || initialFeatured
  );
  const [page, setPage] = useState<number>(1);

  const visibleCategories = useMemo(() => {
    return CATEGORIES.filter((c) => {
      if (!showBooksCategory && c.slug === "books") return false;
      if (allowedCategories && !allowedCategories.includes(c.slug)) return false;
      return true;
    });
  }, [showBooksCategory, allowedCategories]);

  const isBooksCategory = showBooksCategory && category === "books";

  const filteredBooks = useMemo(() => {
    if (!isBooksCategory) return [];
    const q = search.trim().toLowerCase();
    const list = books.filter((b) => {
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) =>
      sort === "oldest"
        ? a.publishedAt.localeCompare(b.publishedAt)
        : b.publishedAt.localeCompare(a.publishedAt)
    );
  }, [isBooksCategory, books, search, sort]);

  const filteredPubs = useMemo(() => {
    if (isBooksCategory) return [];
    const q = search.trim().toLowerCase();
    const list = publications.filter((p) => {
      if (allowedCategories && !allowedCategories.includes(p.category)) {
        return false;
      }
      if (category !== "all" && p.category !== category) return false;
      if (featuredOnly && !p.featured) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) =>
      sort === "oldest"
        ? a.publishedAt.localeCompare(b.publishedAt)
        : b.publishedAt.localeCompare(a.publishedAt)
    );
  }, [isBooksCategory, publications, allowedCategories, category, featuredOnly, search, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredPubs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedPubs = filteredPubs.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectCategory = (slug: string) => {
    setCategory(slug);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectCategory("all")}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
              category === "all"
                ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
            }`}
          >
            جميع الأقسام
          </button>

          {visibleCategories.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => selectCategory(cat.slug)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium border transition-colors ${
                  active
                    ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                    : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-4 border-t border-[#D9C9B5]">
          <div className="flex-1 flex items-center gap-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 focus-within:border-[#B51F28]">
            <Search className="w-4 h-4 text-[#B51F28] shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث بالعنوان أو الكلمات المفتاحية..."
              className="w-full bg-transparent text-sm text-[#24211E] placeholder:text-[#8E8174] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="text-xs font-bold text-[#6A5F55] hover:text-[#B51F28]"
              >
                مسح
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[#6A5F55] ml-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>الترتيب:</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setSort("newest");
                setPage(1);
              }}
              className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                sort === "newest"
                  ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                  : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
              }`}
            >
              الأحدث أولاً
            </button>

            <button
              type="button"
              onClick={() => {
                setSort("oldest");
                setPage(1);
              }}
              className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                sort === "oldest"
                  ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                  : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
              }`}
            >
              الأقدم أولاً
            </button>

            {!isBooksCategory && (
              <button
                type="button"
                onClick={() => {
                  setFeaturedOnly((v) => !v);
                  setPage(1);
                }}
                className={`px-3 py-2 rounded-lg border font-medium transition-colors ${
                  featuredOnly
                    ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                    : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                }`}
              >
                المختارات فقط
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Results */}
      {isBooksCategory ? (
        <section className="space-y-4">
          <p className="text-xs text-[#6A5F55]">
            عدد الكتب المعروضة: {toArabicDigits(filteredBooks.length)}
          </p>
          {filteredBooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center text-sm text-[#6A5F55]">
              لا توجد كتب مطابقة لبحثك حالياً.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-6">
          <div className="flex items-center justify-between text-xs text-[#6A5F55]">
            <span>
              {category === "all" ? "كل الأقسام" : getCategoryLabel(category)} •{" "}
              إجمالي النتائج: {toArabicDigits(filteredPubs.length)} مادة
            </span>
            {(search || category !== "all" || featuredOnly) && (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setSearch("");
                  setFeaturedOnly(false);
                  setPage(1);
                }}
                className="text-[#B51F28] font-bold hover:underline"
              >
                إعادة ضبط التصفية
              </button>
            )}
          </div>

          {pagedPubs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center space-y-3">
              <p className="text-base font-bold text-[#24211E]">
                لم نعثر على مواد مطابقة
              </p>
              <p className="text-sm text-[#6A5F55]">
                جرّب البحث بكلمات أخرى أو استعرض جميع الأقسام.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pagedPubs.map((item) => (
                <ArticleCard key={item.id} item={item} />
              ))}
            </div>
          )}

          {/* Client Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="ترقيم الصفحات"
              className="flex items-center justify-center gap-2 pt-2"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28] disabled:opacity-45"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-bold transition-colors ${
                    p === safePage
                      ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                      : "bg-[#FBF3EA] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28]"
                  }`}
                >
                  {toArabicDigits(p)}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28] disabled:opacity-45"
              >
                <span>التالي</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
