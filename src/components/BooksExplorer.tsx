"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { BookCard } from "@/components/BookCard";
import { toArabicDigits } from "@/lib/format";
import type { Book } from "@/lib/types";

export function BooksExplorer({ books }: { books: Book[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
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
  }, [books, query, sort]);

  return (
    <div className="space-y-6">
      <div className="py-3.5 border-y border-[#E3D8C9] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-2.5 rounded-lg border border-[#E3D8C9] bg-[#FFFFFF] px-3.5 py-2 focus-within:border-[#76232C]">
          <Search className="w-4 h-4 text-[#76232C] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في عناوين الكتب أو الموضوعات..."
            className="w-full bg-transparent text-sm text-[#282421] placeholder:text-[#77716A] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-xs font-bold text-[#77716A] hover:text-[#76232C]"
            >
              مسح
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#77716A]">
            عدد المؤلفات: {toArabicDigits(filtered.length)}
          </span>
          <button
            type="button"
            onClick={() => setSort("newest")}
            className={`min-h-[38px] px-3 rounded-lg border font-medium ${
              sort === "newest"
                ? "bg-[#282421] border-[#282421] text-[#FAF6EF]"
                : "bg-[#FAF6EF] border-[#E3D8C9]"
            }`}
          >
            الأحدث
          </button>
          <button
            type="button"
            onClick={() => setSort("oldest")}
            className={`min-h-[38px] px-3 rounded-lg border font-medium ${
              sort === "oldest"
                ? "bg-[#282421] border-[#282421] text-[#FAF6EF]"
                : "bg-[#FAF6EF] border-[#E3D8C9]"
            }`}
          >
            الأقدم
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 border-y border-dashed border-[#E3D8C9] text-center space-y-2">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filtered.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}
