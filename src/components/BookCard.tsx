import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BookVolume } from "@/components/BookVolume";
import type { Book } from "@/lib/types";

export function BookCard({
  book,
  index = 0,
}: {
  book: Book;
  index?: number;
}) {
  return (
    <article className="group rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#B89554] p-4 sm:p-5 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(40,36,33,0.08)] flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <Link href={`/books/${book.slug}`} className="block max-w-[210px] mx-auto">
          <BookVolume book={book} index={index} />
        </Link>

        <div className="space-y-1.5 text-center sm:text-right">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] text-[#77716A]">
            <span className="font-bold text-[#244C3B]">
              {book.publicationYear}
            </span>
            {book.pagesCount && (
              <>
                <span>•</span>
                <span>{book.pagesCount}</span>
              </>
            )}
          </div>

          <h3 className="text-lg font-bold text-[#282421] leading-snug font-reading">
            <Link
              href={`/books/${book.slug}`}
              className="animated-underline hover:text-[#76232C]"
            >
              {book.title}
            </Link>
          </h3>

          <p className="text-xs font-medium text-[#77716A]">{book.author}</p>

          <p className="text-xs sm:text-sm text-[#282421]/80 line-clamp-2 leading-relaxed">
            {book.shortDescription}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-[#E3D8C9]/80 flex items-center justify-between gap-2 text-xs">
        <span className="text-[#77716A]">{book.edition}</span>
        <Link
          href={`/books/${book.slug}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#76232C] text-[#FAF6EF] font-bold hover:bg-[#5C1820] transition-colors shrink-0"
        >
          <span>عرض الكتاب</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
