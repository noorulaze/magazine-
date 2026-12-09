import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { BooksExplorer } from "@/components/BooksExplorer";
import { MOCK_BOOKS, MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "مكتبة الكتب والمؤلفات",
  description: "عرض المؤلفات والإصدارات التمثيلية في مكتبة الإرشاد.",
};

export default function BooksPage() {
  const leadBook = MOCK_BOOKS[0];

  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-8 animate-editorial">
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 text-center space-y-3">
          <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
            المكتبة والمؤلفات — نماذج عرض
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
            مكتبة الكتب والإصدارات
          </h1>
          <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
            واجهة عرض للكتب والدراسات مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل إصدار.
          </p>
        </section>

        {/* Featured Book Spotlight */}
        {leadBook && (
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-9">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-center">
              <div className="md:col-span-4">
                <Link
                  href={`/books/${leadBook.slug}`}
                  className="block overflow-hidden rounded-2xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[3/4] max-w-[260px] mx-auto shadow-[0_16px_32px_rgba(36,33,30,0.14)]"
                >
                  <img
                    src={leadBook.coverImage}
                    alt={leadBook.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
              </div>
              <div className="md:col-span-8 space-y-4">
                <span className="inline-block px-3 py-1 rounded border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
                  إصدار مميز
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#24211E] font-reading leading-snug">
                  <Link
                    href={`/books/${leadBook.slug}`}
                    className="hover:text-[#B51F28] transition-colors"
                  >
                    {leadBook.title}
                  </Link>
                </h2>
                <p className="text-sm sm:text-base text-[#24211E]/85 leading-relaxed font-reading">
                  {leadBook.fullDescription}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#6A5F55]">
                  <span>{leadBook.publicationYear}</span>
                  <span>•</span>
                  <span>{leadBook.pagesCount}</span>
                  <span>•</span>
                  <span>{leadBook.edition}</span>
                </div>
                <div className="pt-2">
                  <Link
                    href={`/books/${leadBook.slug}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs sm:text-sm font-bold hover:bg-[#96171F] transition-colors"
                  >
                    <span>استعراض تفاصيل الكتاب</span>
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        <BooksExplorer books={MOCK_BOOKS} />
      </div>
    </PublicShell>
  );
}
