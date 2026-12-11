import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicShell } from "@/components/PublicShell";
import { BooksExplorer } from "@/components/BooksExplorer";
import { EditorialImage } from "@/components/EditorialImage";
import { BotanicalCorner } from "@/components/EditorialDecor";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getBooks, getScholarProfile } from "@/lib/queries";

export const metadata: Metadata = {
  title: "المكتبة",
  description: "مكتبة المؤلفات والإصدارات في أرشيف الإرشاد.",
};

async function BooksContent() {
  await connection();
  const [profile, books] = await Promise.all([
    getScholarProfile(),
    getBooks({ includeDrafts: false, limit: 100 }),
  ]);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-7 animate-editorial">
        <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-[#FAF6EF] editorial-lattice">
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -top-2 -right-2 opacity-75" />
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-9 lg:p-10 space-y-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#244C3B]/10 border border-[#244C3B]/20 text-xs font-bold text-[#244C3B]">
                خزانة المؤلفات والإصدارات
              </span>
              <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-[#76232C] font-reading">
                المكتبة
              </h1>
              <p className="text-sm sm:text-base text-[#5E5750] max-w-xl leading-relaxed font-reading">
                كتب قيّمة ودراسات منهجية مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل إصدار.
              </p>
            </div>
            <div className="md:col-span-5 relative h-44 md:h-56 bg-[#EFE2D1]">
              <EditorialImage
                src="/images/archive-library.jpg"
                alt="مكتبة الإرشاد"
                priority
                className="w-full h-full object-cover"
              />
              <span
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/30 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </header>

        <BooksExplorer books={books} />
      </div>
    </PublicShell>
  );
}

export default function BooksPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BooksContent />
    </Suspense>
  );
}
