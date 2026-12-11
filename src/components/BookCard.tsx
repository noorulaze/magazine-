import React, { memo } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { BookVolume } from "@/components/BookVolume";
import type { Book } from "@/lib/types";

export const BookCard = memo(function BookCard({
  book,
  index = 0,
}: {
  book: Book;
  index?: number;
}) {
  return (
    <article className="group rounded-2xl border border-[#D5BE94]/70 bg-[#FFFDF9] hover:border-[#B89554] overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1.5 hover:shadow-[0_18px_36px_rgba(40,36,33,0.1)] flex flex-col justify-between">
      {/* Upper Library Alcove + Realistic Shelf Plinth */}
      <div className="relative bg-gradient-to-b from-[#EFE2D1]/75 via-[#F6EBDC] to-[#E6D4BA]/65 pt-6 pb-4 px-6 border-b border-[#D5BE94]/60">
        <Link href={`/books/${book.slug}`} prefetch={true} className="block max-w-[190px] sm:max-w-[205px] mx-auto relative z-10">
          <BookVolume book={book} index={index} priority={index < 2} />
        </Link>
        {/* Curated Wooden Shelf Ledge */}
        <div
          aria-hidden="true"
          className="library-shelf-ledge h-2.5 w-[88%] mx-auto -mt-1.5 rounded-full relative z-0 opacity-90"
        />
      </div>

      {/* Elevated Typographic Book Information */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2 text-right">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#244C3B]/10 border border-[#244C3B]/20 font-bold text-[#244C3B]">
              <BookOpen className="w-3 h-3" />
              <span>{book.publicationYear}</span>
            </span>
            {book.pagesCount && (
              <span className="text-[#77716A] font-medium">{book.pagesCount}</span>
            )}
          </div>

          <h3 className="text-lg xl:text-xl font-extrabold text-[#282421] leading-snug font-reading">
            <Link
              href={`/books/${book.slug}`}
              className="animated-underline hover:text-[#76232C]"
            >
              {book.title}
            </Link>
          </h3>

          <p className="text-xs font-bold text-[#76523B]">{book.author}</p>

          <p className="text-xs sm:text-sm text-[#282421]/80 line-clamp-2 leading-relaxed">
            {book.shortDescription}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E3D8C9] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#77716A] font-medium">{book.edition}</span>
          <Link
            href={`/books/${book.slug}`}
            prefetch={true}
            className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 px-4 min-[1024px]:px-3.5 py-1.5 rounded-full bg-[#76232C] text-[#FAF6EF] font-bold hover:bg-[#5C1820] transition-colors duration-150 shrink-0 shadow-xs"
          >
            <span>عرض الكتاب</span>
            <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
});
