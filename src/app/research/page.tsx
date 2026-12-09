import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import { getScholarProfile, queryPublications } from "@/lib/queries";

export const metadata: Metadata = {
  title: "البحوث والدراسات",
  description: "البحوث العلمية والدراسات التحقيقية والمنهجية في أرشيف الإرشاد.",
};

async function ResearchContent() {
  await connection();
  const profile = await getScholarProfile();
  const { items } = await queryPublications({
    category: "research",
    page: 1,
    pageSize: 30,
  });

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 animate-editorial">
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 text-center space-y-3">
          <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
            الدراسات المحكمة والمنهجية
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
            البحوث والدراسات
          </h1>
          <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
            أبحاث تأصيلية في علوم اللغة والتراث والتحقيق النصي والدراسات الفكرية والحضارية.
          </p>
        </section>

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center text-sm text-[#6A5F55]">
            لا توجد بحوث منشورة حالياً.
          </div>
        ) : (
          <div className="space-y-5">
            {items.map((item) => (
              <article
                key={item.id}
                className="group rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7 hover:border-[#B51F28]/65 transition-all"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-4">
                    <Link
                      href={`/articles/${item.slug}`}
                      className="block overflow-hidden rounded-xl border border-[#D9C9B5] aspect-[16/10] bg-[#F1E5D6]"
                    >
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                  </div>

                  <div className="md:col-span-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#6A5F55]">
                      <span className="px-2.5 py-0.5 rounded border border-[#D9C9B5] bg-[#F8EBDD] font-bold text-[#24211E]">
                        بحث ودراسة
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatArabicDate(item.publishedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {toArabicDigits(item.readingMinutes)} د قراءة
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-bold text-[#B51F28] font-reading leading-snug group-hover:underline">
                      <Link href={`/articles/${item.slug}`}>{item.title}</Link>
                    </h2>

                    <p className="text-sm sm:text-base text-[#24211E]/85 leading-relaxed">
                      {item.excerpt}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="flex flex-wrap gap-1.5">
                        {item.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-0.5 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-[11px] text-[#6A5F55]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>

                      <Link
                        href={`/articles/${item.slug}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F] transition-colors"
                      >
                        <span>قراءة البحث كاملاً</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}

export default function ResearchPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ResearchContent />
    </Suspense>
  );
}
