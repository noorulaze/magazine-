"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, ArrowLeft, ArrowRight } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BookCard } from "@/components/BookCard";
import {
  CATEGORIES,
  getCategoryLabel,
  isLegacyArchiveCategory,
  isValidCategory,
  resolvePublicCategorySlug,
} from "@/lib/constants";
import { toArabicDigits } from "@/lib/format";
import type { Book, Publication } from "@/lib/types";

interface ArchiveExplorerProps {
  publications: Publication[];
  books?: Book[];
  initialCategory?: string;
  initialFeatured?: boolean;
  initialQuery?: string;
  pageSize?: number;
}

export function ArchiveExplorer({
  publications,
  books = [],
  initialCategory = "all",
  initialFeatured = false,
  initialQuery = "",
  pageSize = 6,
}: ArchiveExplorerProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");
  const urlQuery = searchParams.get("q");
  const urlFeatured = searchParams.get("featured");
  const urlSig = `${urlCategory ?? ""}|${urlQuery ?? ""}|${urlFeatured ?? ""}`;

  const [prevUrlSig, setPrevUrlSig] = useState<string>(urlSig);
  const [category, setCategory] = useState<string>(urlCategory || initialCategory);
  const [search, setSearch] = useState<string>(urlQuery ?? initialQuery);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(
    urlFeatured === "1" || initialFeatured
  );
  const [page, setPage] = useState<number>(1);

  if (urlSig !== prevUrlSig) {
    setPrevUrlSig(urlSig);
    setCategory(urlCategory || initialCategory);
    setSearch(urlQuery ?? initialQuery);
    setFeaturedOnly(urlFeatured === "1" || initialFeatured);
    setPage(1);
  }

  const archiveTabs = CATEGORIES;

  const deferredSearch = useDeferredValue(search);
  const isBooksCategory = category === "books";

  const filteredBooks = useMemo(() => {
    if (!isBooksCategory) return [];
    const q = deferredSearch.trim().toLowerCase();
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
  }, [isBooksCategory, books, deferredSearch, sort]);

  const filteredPubs = useMemo(() => {
    if (isBooksCategory) return [];
    const q = deferredSearch.trim().toLowerCase();
    const list = publications.filter((p) => {
      if (category !== "all") {
        if (isValidCategory(category)) {
          if (resolvePublicCategorySlug(p.category) !== category) return false;
        } else if (isLegacyArchiveCategory(category)) {
          if (p.category !== category) return false;
        } else {
          return false;
        }
      }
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
  }, [isBooksCategory, publications, category, featuredOnly, deferredSearch, sort]);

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
      {/* Search + Category Pills inspired by the Design Board */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 flex items-center gap-2.5 rounded-full border border-[#D5BE94] bg-[#FFFDF9] px-4 py-1 md:py-2.5 shadow-sm focus-within:border-[#76232C] focus-within:ring-2 focus-within:ring-[#76232C]/15">
            <Search className="w-4 h-4 text-[#76232C] shrink-0" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث في المراجعات، المقالات، القصائد، القصص، والآراء..."
              className="w-full min-h-[42px] md:min-h-0 bg-transparent text-base md:text-sm text-[#282421] placeholder:text-[#77716A] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="min-h-[44px] min-w-[44px] min-[1024px]:min-h-0 min-[1024px]:min-w-0 inline-flex items-center justify-center text-xs font-bold text-[#77716A] hover:text-[#76232C]"
              >
                مسح
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[#77716A] ml-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B89554]" />
              <span>الترتيب:</span>
            </span>

            <button
              type="button"
              onClick={() => {
                setSort("newest");
                setPage(1);
              }}
              className={`min-h-[44px] min-[1024px]:min-h-[38px] px-3.5 rounded-full border font-medium transition-colors ${
                sort === "newest"
                  ? "bg-[#244C3B] border-[#244C3B] text-[#FAF6EF]"
                  : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#244C3B]"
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
              className={`min-h-[44px] min-[1024px]:min-h-[38px] px-3.5 rounded-full border font-medium transition-colors ${
                sort === "oldest"
                  ? "bg-[#244C3B] border-[#244C3B] text-[#FAF6EF]"
                  : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#244C3B]"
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
                className={`min-h-[44px] min-[1024px]:min-h-[38px] px-3.5 rounded-full border font-medium transition-colors ${
                  featuredOnly
                    ? "bg-[#B89554] border-[#B89554] text-[#FAF6EF]"
                    : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#B89554]"
                }`}
              >
                المختارات فقط
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => selectCategory("all")}
            className={`min-h-[44px] min-[1024px]:min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold border transition-colors duration-150 ${
              category === "all"
                ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF] shadow-sm"
                : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#244C3B] hover:text-[#244C3B]"
            }`}
          >
            الكل
          </button>

          {archiveTabs.map((cat) => {
            const active = category === cat.slug;
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => selectCategory(cat.slug)}
                className={`min-h-[44px] min-[1024px]:min-h-[40px] px-4 rounded-full text-xs sm:text-sm font-bold border transition-colors duration-150 ${
                  active
                    ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF] shadow-sm"
                    : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#244C3B] hover:text-[#244C3B]"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results */}
      {isBooksCategory ? (
        <section className="space-y-4 animate-soft-fade">
          <p className="text-xs text-[#77716A]">
            عدد المؤلفات: {toArabicDigits(filteredBooks.length)}
          </p>
          {filteredBooks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D5BE94] bg-[#EFE2D1]/40 py-10 text-center space-y-2">
              <p className="text-sm font-bold text-[#282421]">
                لم نعثر على مؤلفات مطابقة لعبارة البحث
              </p>
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-xs font-bold text-[#76232C] hover:underline"
              >
                عرض جميع المؤلفات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredBooks.map((book, idx) => (
                <BookCard key={book.id} book={book} index={idx} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section key={`${category}-${safePage}`} className="space-y-6 animate-soft-fade">
          <div className="flex items-center justify-between text-xs text-[#77716A] pb-2 border-b border-[#E3D8C9]">
            <span>
              <strong className="text-[#244C3B]">
                {category === "all" ? "كل التصنيفات" : getCategoryLabel(category)}
              </strong>{" "}
              • عدد النتائج: {toArabicDigits(filteredPubs.length)}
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
                className="text-[#76232C] font-bold hover:underline"
              >
                إعادة ضبط البحث
              </button>
            )}
          </div>

          {pagedPubs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D5BE94] bg-[#EFE2D1]/40 py-12 text-center space-y-2">
              <p className="text-base font-bold text-[#282421]">
                لم نعثر على مواد مطابقة في هذا التصنيف
              </p>
              <p className="text-sm text-[#77716A]">
                جرّب البحث بكلمات مختلفة أو انتقل إلى عرض كل التصنيفات.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setSearch("");
                  setFeaturedOnly(false);
                  setPage(1);
                }}
                className="mt-2 inline-block px-5 py-2 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold"
              >
                عرض كل المواد
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 xl:gap-7">
              {pagedPubs.map((item) => (
                <ArticleCard key={item.id} item={item} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="ترقيم الصفحات"
              className="flex flex-wrap items-center justify-center gap-2 pt-2"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[44px] min-[1024px]:min-h-[40px] inline-flex items-center gap-1 px-3.5 rounded-full border border-[#E3D8C9] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C] disabled:opacity-40"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>السابق</span>
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-11 h-11 min-[1024px]:w-10 min-[1024px]:h-10 rounded-full border flex items-center justify-center text-xs font-bold transition-colors ${
                    p === safePage
                      ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF] shadow-sm"
                      : "bg-[#FFFDF9] border-[#E3D8C9] text-[#282421] hover:border-[#76232C]"
                  }`}
                >
                  {toArabicDigits(p)}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[44px] min-[1024px]:min-h-[40px] inline-flex items-center gap-1 px-3.5 rounded-full border border-[#E3D8C9] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C] disabled:opacity-40"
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
