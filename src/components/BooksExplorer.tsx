"use client";

import React, { useDeferredValue, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { toArabicDigits } from "@/lib/format";
import type { Book } from "@/lib/types";

export function BooksExplorer({ books }: { books: Book[] }) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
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
  }, [books, deferredQuery, sort]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-2.5 rounded-full border border-[#D5BE94] bg-[#FFFDF9] px-4 py-1 md:py-2.5 shadow-sm focus-within:border-[#76232C]">
          <Search className="w-4 h-4 text-[#76232C] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في الكتب أو الموضوعات..."
            className="w-full min-h-[42px] md:min-h-0 bg-transparent text-base md:text-sm text-[#282421] placeholder:text-[#77716A] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="min-h-[44px] min-w-[44px] min-[1024px]:min-h-0 min-[1024px]:min-w-0 inline-flex items-center justify-center text-xs font-bold text-[#77716A] hover:text-[#76232C]"
            >
              مسح
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#77716A]">
            عدد المؤلفات: {toArabicDigits(filtered.length)}
          </span>
          <button
            type="button"
            onClick={() => setSort("newest")}
            className={`min-h-[44px] min-[1024px]:min-h-[38px] px-3.5 rounded-full border font-bold transition-colors duration-150 ${
              sort === "newest"
                ? "bg-[#244C3B] border-[#244C3B] text-[#FAF6EF]"
                : "bg-[#FFFDF9] border-[#E3D8C9]"
            }`}
          >
            الأحدث
          </button>
          <button
            type="button"
            onClick={() => setSort("oldest")}
            className={`min-h-[44px] min-[1024px]:min-h-[38px] px-3.5 rounded-full border font-bold transition-colors duration-150 ${
              sort === "oldest"
                ? "bg-[#244C3B] border-[#244C3B] text-[#FAF6EF]"
                : "bg-[#FFFDF9] border-[#E3D8C9]"
            }`}
          >
            الأقدم
          </button>
        </div>
      </div>

      {books.length === 0 ? (
        <div className="py-14 px-6 rounded-2xl border border-dashed border-[#D5BE94] bg-[#EFE2D1]/40 text-center space-y-2.5">
          <p className="text-base font-extrabold text-[#76232C] font-reading">
            لا توجد كتب منشورة في المكتبة حالياً.
          </p>
          <p className="text-xs sm:text-sm text-[#5E5750] max-w-md mx-auto leading-relaxed">
            ستُضاف المؤلفات والإصدارات المحقّقة هنا فور اعتمادها وتجهيزها للنشر.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 rounded-xl border border-dashed border-[#D5BE94] bg-[#EFE2D1]/40 text-center space-y-2">
          <p className="text-sm font-bold text-[#282421]">
            لا توجد كتب مطابقة لعبارة البحث «{query}»
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-xs font-bold text-[#76232C] hover:underline"
          >
            عرض جميع الكتب
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 books-tablet-grid gap-6 xl:gap-8">
          {filtered.map((book, idx) => (
            <BookCard key={book.id} book={book} index={idx} />
          ))}
        </div>
      )}
    </div>
  );
}
