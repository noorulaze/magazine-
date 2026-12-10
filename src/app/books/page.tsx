import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { BooksExplorer } from "@/components/BooksExplorer";
import { BotanicalCorner } from "@/components/EditorialDecor";
import { toArabicDigits } from "@/lib/format";
import { MOCK_BOOKS, MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "المكتبة",
  description: "مكتبة المؤلفات والإصدارات في أرشيف الإرشاد.",
};

export default function BooksPage() {
  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-8 animate-editorial">
        <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-gradient-to-l from-[#EFE2D1]/80 via-[#FAF6EF] to-[#EFE2D1]/40 editorial-lattice">
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -top-2 -right-2 opacity-70" />
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-9 lg:p-10 space-y-2.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#244C3B]/10 border border-[#244C3B]/20 text-xs font-bold text-[#244C3B]">
                <span>المؤلفات والإصدارات</span>
                <span>•</span>
                <span>{toArabicDigits(MOCK_BOOKS.length)} كتب محققة</span>
              </span>
              <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-[#76232C] font-reading">
                المكتبة
              </h1>
              <p className="text-sm sm:text-base text-[#5E5750] max-w-2xl leading-relaxed font-reading">
                كتب قيّمة ودراسات منهجية مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل إصدار.
              </p>
            </div>
            <div className="md:col-span-5 relative h-44 md:h-56 xl:h-60 bg-[#EFE2D1]">
              <img
                src="/images/archive-library.jpg"
                alt="مكتبة الإرشاد"
                className="w-full h-full object-cover"
              />
              <span
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/35 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </header>

        <BooksExplorer books={MOCK_BOOKS} />
      </div>
    </PublicShell>
  );
}
