import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicShell } from "@/components/PublicShell";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { EditorialImage } from "@/components/EditorialImage";
import { PageSkeleton } from "@/components/PageSkeleton";
import { BotanicalCorner } from "@/components/EditorialDecor";
import {
  getBooks,
  getScholarProfile,
  queryPublications,
} from "@/lib/queries";

export const metadata: Metadata = {
  title: "الأرشيف",
  description:
    "تصفح المقالات والمقالات الفكرية والبحوث والدراسات والشعر والمراجعات والمنشورات في أرشيف الإرشاد.",
};

async function ArchiveContent() {
  await connection();
  const [profile, pubsRes, books] = await Promise.all([
    getScholarProfile(),
    queryPublications({ status: "published", page: 1, pageSize: 100 }),
    getBooks({ includeDrafts: false, limit: 100 }),
  ]);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-7 animate-editorial">
        <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-[#FAF6EF] editorial-lattice">
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -top-2 -right-2 opacity-75" />
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            <div className="lg:col-span-7 p-6 sm:p-9 lg:p-10 space-y-2.5 text-center lg:text-right">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#244C3B]/10 border border-[#244C3B]/20 text-xs font-bold text-[#244C3B]">
                السجل المعرفي الشامل
              </span>
              <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold text-[#76232C] font-reading">
                الأرشيف
              </h1>
              <p className="text-sm sm:text-base text-[#5E5750] max-w-2xl mx-auto lg:mx-0 leading-relaxed font-reading">
                تصفح المقالات، والمقالات الفكرية، والبحوث والدراسات، والشعر، والمراجعات، والمنشورات في مكان واحد.
              </p>
            </div>
            <div className="hidden lg:block lg:col-span-5 relative h-52 xl:h-56 bg-[#EFE2D1]">
              <EditorialImage
                src="/images/research-manuscripts.jpg"
                alt="مخطوطات ودراسات الأرشيف"
                priority
                className="w-full h-full object-cover"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/35 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </header>

        <ArchiveExplorer
          publications={pubsRes.items}
          books={books}
          pageSize={6}
        />
      </div>
    </PublicShell>
  );
}

export default function ArchivePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArchiveContent />
    </Suspense>
  );
}
