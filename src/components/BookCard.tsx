import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Book } from "@/lib/types";

export function BookCard({ book }: { book: Book }) {
  return (
    <article className="group rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-5 hover:border-[#B51F28]/65 transition-all flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <Link
          href={`/books/${book.slug}`}
          className="block overflow-hidden rounded-xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[3/4] shadow-[0_10px_24px_rgba(36,33,30,0.08)]"
        >
          <img
            src={book.coverImage}
            alt={book.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#6A5F55]">
            <span className="px-2 py-0.5 rounded border border-[#D9C9B5] bg-[#F8EBDD]">
              {book.publicationYear || "إصدار"}
            </span>
            {book.pagesCount && <span>{book.pagesCount}</span>}
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-[#B51F28] leading-snug font-reading group-hover:underline">
            <Link href={`/books/${book.slug}`}>{book.title}</Link>
          </h3>

          <p className="text-xs font-medium text-[#24211E]">{book.author}</p>

          <p className="text-xs sm:text-sm text-[#24211E]/80 line-clamp-3 leading-relaxed">
            {book.shortDescription}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[#D9C9B5]/80 flex items-center justify-between text-xs">
        <span className="text-[#6A5F55] line-clamp-1">{book.edition}</span>
        <Link
          href={`/books/${book.slug}`}
          className="inline-flex items-center gap-1 font-bold text-[#B51F28] shrink-0"
        >
          <span>تفاصيل الكتاب</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
