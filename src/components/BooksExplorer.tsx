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
      <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex-1 flex items-center gap-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 focus-within:border-[#B51F28]">
          <Search className="w-4 h-4 text-[#B51F28] shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث في عناوين الكتب أو الموضوعات..."
            className="w-full bg-transparent text-sm text-[#24211E] placeholder:text-[#8E8174] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-[#6A5F55]">
            {toArabicDigits(filtered.length)} كتب
          </span>
          <button
            type="button"
            onClick={() => setSort("newest")}
            className={`px-3 py-2 rounded-lg border font-medium ${
              sort === "newest"
                ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                : "bg-[#F8EBDD] border-[#D9C9B5]"
            }`}
          >
            الأحدث
          </button>
          <button
            type="button"
            onClick={() => setSort("oldest")}
            className={`px-3 py-2 rounded-lg border font-medium ${
              sort === "oldest"
                ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                : "bg-[#F8EBDD] border-[#D9C9B5]"
            }`}
          >
            الأقدم
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center text-sm text-[#6A5F55]">
          لا توجد كتب مطابقة لعبارة البحث.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  );
}
