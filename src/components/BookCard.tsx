import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Book } from "@/lib/types";

export function BookCard({ book }: { book: Book }) {
  return (
    <article className="group flex flex-col justify-between gap-3.5 pb-5 border-b border-[#E3D8C9]">
      <div className="space-y-3.5">
        <Link
          href={`/books/${book.slug}`}
          className="block overflow-hidden rounded-lg border border-[#E3D8C9] bg-[#F1E7D9] aspect-[3/4] shadow-[0_8px_22px_rgba(40,36,33,0.08)]"
        >
          <img
            src={book.coverImage}
            alt={book.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#77716A]">
            <span className="font-bold text-[#76232C]">
              {book.publicationYear}
            </span>
            {book.pagesCount && (
              <>
                <span>•</span>
                <span>{book.pagesCount}</span>
              </>
            )}
          </div>

          <h3 className="text-lg font-bold text-[#282421] leading-snug font-reading group-hover:text-[#76232C] transition-colors">
            <Link href={`/books/${book.slug}`}>{book.title}</Link>
          </h3>

          <p className="text-xs font-medium text-[#77716A]">{book.author}</p>

          <p className="text-xs sm:text-sm text-[#282421]/80 line-clamp-2 leading-relaxed">
            {book.shortDescription}
          </p>
        </div>
      </div>

      <div className="pt-2 flex items-center justify-between text-xs">
        <span className="text-[#77716A]">{book.edition}</span>
        <Link
          href={`/books/${book.slug}`}
          className="inline-flex items-center gap-1 font-bold text-[#76232C] hover:underline shrink-0"
        >
          <span>تفاصيل الكتاب</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
