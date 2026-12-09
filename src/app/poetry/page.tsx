import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Feather, Calendar } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { formatArabicDate } from "@/lib/format";
import { MOCK_PROFILE, MOCK_PUBLICATIONS } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "ديوان الشعر",
  description: "قصائد ومقطوعات شعرية في أرشيف الإرشاد الأدبي.",
};

export default function PoetryPage() {
  const poems = MOCK_PUBLICATIONS.filter((p) => p.category === "poetry");
  const leadPoem = poems[0];

  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-8 animate-editorial">
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 text-center space-y-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
            <Feather className="w-3.5 h-3.5" />
            <span>ديوان الشعر والوجدان</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
            الشعر والقصائد
          </h1>
          <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
            مختارات شعرية تمثيلية موزونة على البحور الخليلية في التأمل والسكينة وطلب العلم.
          </p>
        </section>

        {/* Featured Poem Couplet Spotlight */}
        {leadPoem && (
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <Link
                  href={`/articles/${leadPoem.slug}`}
                  className="block overflow-hidden rounded-2xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[3/4] max-w-[300px] mx-auto"
                >
                  <img
                    src={leadPoem.coverImage}
                    alt={leadPoem.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <div className="flex items-center gap-3 text-xs text-[#6A5F55]">
                  <span className="px-2.5 py-0.5 rounded border border-[#D9C9B5] bg-[#F8EBDD] font-bold text-[#B51F28]">
                    قصيدة مختارة
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatArabicDate(leadPoem.publishedAt)}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#B51F28] font-reading leading-snug">
                  <Link
                    href={`/articles/${leadPoem.slug}`}
                    className="hover:underline"
                  >
                    {leadPoem.title}
                  </Link>
                </h2>

                <div className="rounded-2xl border border-[#D9C9B5] bg-[#F8EBDD] p-5 sm:p-6 space-y-3 font-reading text-base sm:text-lg text-[#24211E]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-center">
                    <span>سَرَى الصُّبْحُ فِي أُفْقِ المَدَى يَتَبَسَّمُ</span>
                    <span>وَفِي القَلْبِ نَبْضٌ بِاليَقِينِ يُتَمْتِمُ</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-center">
                    <span>تَرَكْنَا ضَجِيجَ العَابِرِينَ وَرَاءَنَا</span>
                    <span>وَجِئْنَا إِلَى بَابِ السَّكِينَةِ نَحْلُمُ</span>
                  </div>
                </div>

                <Link
                  href={`/articles/${leadPoem.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs sm:text-sm font-bold hover:bg-[#96171F] transition-colors"
                >
                  <span>قراءة القصيدة كاملة</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* All Poems Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {poems.map((poem) => (
            <article
              key={poem.id}
              className="group rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 flex flex-col justify-between gap-4 hover:border-[#B51F28] transition-colors"
            >
              <div className="space-y-3">
                <Link
                  href={`/articles/${poem.slug}`}
                  className="block overflow-hidden rounded-xl border border-[#D9C9B5] aspect-[16/10] bg-[#F1E5D6]"
                >
                  <img
                    src={poem.coverImage}
                    alt={poem.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
                <span className="inline-block px-2 py-0.5 text-[10px] rounded border border-[#D9C9B5] bg-[#F8EBDD] text-[#6A5F55]">
                  شعر
                </span>
                <h3 className="text-lg font-bold text-[#B51F28] font-reading leading-snug group-hover:underline">
                  <Link href={`/articles/${poem.slug}`}>{poem.title}</Link>
                </h3>
                <p className="text-xs sm:text-sm text-[#24211E]/80 line-clamp-2 leading-relaxed">
                  {poem.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-[#D9C9B5] flex items-center justify-between text-xs text-[#6A5F55]">
                <span>{formatArabicDate(poem.publishedAt)}</span>
                <Link
                  href={`/articles/${poem.slug}`}
                  className="font-bold text-[#24211E] group-hover:text-[#B51F28] inline-flex items-center gap-1"
                >
                  <span>قراءة</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </section>
      </div>
    </PublicShell>
  );
}
