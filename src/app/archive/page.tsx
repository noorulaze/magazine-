import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { PageSkeleton } from "@/components/PageSkeleton";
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
        <div className="space-y-6 animate-editorial">
          <header className="space-y-2 pb-2">
            <span className="text-xs font-bold text-[#76232C]">
              السجل المعرفي الشامل
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282421] font-reading">
              الأرشيف
            </h1>
            <p className="text-sm sm:text-base text-[#77716A] max-w-2xl leading-relaxed">
              تصفح المقالات، والمقالات الفكرية، والبحوث والدراسات، والشعر، والمراجعات، والمنشورات في فهرس واحد.
            </p>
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
