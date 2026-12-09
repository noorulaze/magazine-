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
  title: "الأرشيف الرقمي",
  description:
    "تصفح الأرشيف الكامل للمقالات والكتب والمقالات الفكرية والشعر والبحوث والدراسات والمنشورات.",
};

export default function ArchivePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PublicShell profile={MOCK_PROFILE}>
        <div className="space-y-7 animate-editorial">
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-9 text-center space-y-3">
            <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
              السجل المعرفي الشامل
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
              الأرشيف الرقمي
            </h1>
            <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
              استعرض كافة المقالات الفكرية، البحوث والدراسات، القصائد، الكتب، والمنشورات مرتبةً ومفهرسةً في واجهةٍ تفاعلية.
            </p>
          </section>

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
