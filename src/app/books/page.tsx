import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { BooksExplorer } from "@/components/BooksExplorer";
import { MOCK_BOOKS, MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "المكتبة",
  description: "مكتبة المؤلفات والإصدارات في أرشيف الإرشاد.",
};

export default function BooksPage() {
  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-7 animate-editorial">
        <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94]/80 bg-[#EFE2D1]/55 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-8 space-y-2">
              <span className="inline-block text-xs font-bold text-[#244C3B]">
                المؤلفات والإصدارات
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#76232C] font-reading">
                المكتبة
              </h1>
              <p className="text-sm sm:text-base text-[#282421]/80 max-w-xl leading-relaxed">
                كتب قيّمة ودراسات منهجية مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل إصدار.
              </p>
            </div>
            <div className="md:col-span-5 h-40 md:h-52">
              <img
                src="/images/archive-library.jpg"
                alt="مكتبة الإرشاد"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </header>

        <BooksExplorer books={MOCK_BOOKS} />
      </div>
    </PublicShell>
  );
}
