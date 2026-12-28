import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ArchiveExplorer } from "@/components/ArchiveExplorer";
import { EditorialImage } from "@/components/EditorialImage";
import { BotanicalCorner } from "@/components/EditorialDecor";
import { getCachedArchiveData } from "@/lib/public-cache";

export const metadata: Metadata = {
  title: "الأرشيف",
  description:
    "تصفح المراجعات والمقالات والقصائد والقصص والآراء في مجلة مليبار الرقمية.",
  alternates: {
    canonical: "/archive",
  },
};

function ArchiveControlsPlaceholder() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 h-12 rounded-full bg-[#EFE2D1]/55 animate-pulse" />
          <div className="h-11 md:h-10 w-full md:w-72 rounded-full bg-[#EFE2D1]/45 animate-pulse" />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-11 lg:h-10 w-24 rounded-full bg-[#EFE2D1]/45 animate-pulse" />
          ))}
        </div>
      </div>
      <div className="h-7 w-44 rounded bg-[#EFE2D1]/40 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 xl:gap-7">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-[360px] rounded-2xl border border-[#E3D8C9] bg-[#EFE2D1]/35 animate-pulse" />
        ))}
      </div>
      <div className="flex justify-center pt-2">
        <div className="h-10 w-52 rounded-full bg-[#EFE2D1]/40 animate-pulse" />
      </div>
    </div>
  );
}

export default async function ArchivePage() {
  const { publications, books } = await getCachedArchiveData();

  return (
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
                تصفح المراجعات والمقالات والقصائد والقصص والآراء في مكان واحد.
              </p>
            </div>
            <div className="hidden lg:block lg:col-span-5 relative h-52 xl:h-56 bg-[#EFE2D1]">
              <EditorialImage
                src="/images/editorial/banner-archive-shelves.jpg"
                alt="خزائن مكتبة مجلة مليبار الرقمية المصفوفة بالمجلدات ولفائف المخطوطات بجانب نافذة مضيئة"
                mode="fill"
                objectPosition="object-center"
                priority
                className="w-full h-full"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/35 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </header>

        <Suspense fallback={<ArchiveControlsPlaceholder />}>
          <ArchiveExplorer
            publications={publications}
            books={books}
            pageSize={6}
          />
        </Suspense>
      </div>
  );
}
