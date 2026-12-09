import React, { Suspense } from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { PageSkeleton } from "@/components/PageSkeleton";
import { MOCK_PROFILE, MOCK_PUBLICATIONS } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "المقالات والكتابات",
  description: "قائمة المقالات والمقالات الفكرية والمنشورات في أرشيف الإرشاد.",
};

export default function ArticlesListingPage() {
  const articleCategories = ["articles", "essays", "publications"];

  return (
    <Suspense fallback={<PageSkeleton />}>
      <PublicShell profile={MOCK_PROFILE}>
        <div className="space-y-7 animate-editorial">
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-9 text-center space-y-3">
            <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
              المقالات والتأملات الفكرية
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
              المقالات والمنشورات
            </h1>
            <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
              نصوص نثرية ومقالات نقدية وفكرية تعالج قضايا اللغة والأدب والوعي الثقافي المعاصر.
            </p>
          </section>

          <ArchiveExplorer
            publications={MOCK_PUBLICATIONS}
            allowedCategories={articleCategories}
            showBooksCategory={false}
            pageSize={6}
          />
        </div>
      </PublicShell>
    </Suspense>
  );
}
