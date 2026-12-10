import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { PageSkeleton } from "@/components/PageSkeleton";
import { BotanicalCorner } from "@/components/EditorialDecor";
import {
  MOCK_BOOKS,
  MOCK_PROFILE,
  MOCK_PUBLICATIONS,
} from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "الأرشيف",
  description:
    "تصفح المقالات والمقالات الفكرية والبحوث والدراسات والشعر والمراجعات والمنشورات في أرشيف الإرشاد.",
};

export default function ArchivePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PublicShell profile={MOCK_PROFILE}>
        <div className="space-y-7 animate-editorial">
          <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94]/80 bg-gradient-to-l from-[#EFE2D1]/70 via-[#FAF6EF] to-[#EFE2D1]/45 px-6 py-7 sm:py-9 text-center editorial-lattice">
            <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -top-2 -right-2 opacity-75" />
            <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -bottom-2 -left-2 rotate-180 opacity-75" />
            <div className="relative space-y-2">
              <span className="inline-block text-xs font-bold text-[#244C3B]">
                السجل المعرفي الشامل
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#76232C] font-reading">
                الأرشيف
              </h1>
              <p className="text-sm sm:text-base text-[#77716A] max-w-2xl mx-auto leading-relaxed">
                تصفح المقالات، والمقالات الفكرية، والبحوث والدراسات، والشعر، والمراجعات، والمنشورات في مكان واحد.
              </p>
            </div>
          </header>

          <ArchiveExplorer
            publications={MOCK_PUBLICATIONS}
            books={MOCK_BOOKS}
            pageSize={6}
          />
        </div>
      </PublicShell>
    </Suspense>
  );
}
