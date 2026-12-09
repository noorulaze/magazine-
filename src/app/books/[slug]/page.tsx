import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, FileText, Layers } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { ShareButtons } from "@/components/ShareButtons";
import {
  MOCK_BOOKS,
  MOCK_PROFILE,
  MOCK_PUBLICATIONS,
} from "@/lib/mock-data";

export function generateStaticParams() {
  return MOCK_BOOKS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const book = MOCK_BOOKS.find((b) => b.slug === decoded);
  if (!book) return { title: "كتاب غير موجود" };
  return {
    title: book.title,
    description: book.shortDescription,
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  const book = MOCK_BOOKS.find((b) => b.slug === decoded);
  if (!book) {
    notFound();
  }

  const relatedArticles = MOCK_PUBLICATIONS.filter((p) => p.bookId === book.id);

  const infoRows = [
    { label: "الصفة / المؤلف", value: book.author },
    { label: "سنة العرض", value: book.publicationYear },
    { label: "جهة النشر", value: book.publisher },
    { label: "عدد الصفحات", value: book.pagesCount },
    { label: "الطبعة", value: book.edition },
    { label: "ملاحظة التوثيق", value: book.isbn },
  ].filter((r) => Boolean(r.value));

  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-8 animate-editorial">
        <div className="flex items-center justify-between">
          <Link
            href="/books"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6A5F55] hover:text-[#B51F28] transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة إلى مكتبة الكتب</span>
          </Link>
        </div>

        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[3/4] shadow-[0_18px_40px_rgba(36,33,30,0.14)]">
                <img
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <ShareButtons title={book.title} />
            </div>

            <div className="lg:col-span-8 space-y-6">
              <div className="space-y-3 pb-5 border-b border-[#D9C9B5]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>بطاقة كتاب — نموذج عرض</span>
                </span>

                <h1 className="text-2xl sm:text-4xl font-extrabold text-[#B51F28] leading-snug font-reading">
                  {book.title}
                </h1>

                <p className="text-sm sm:text-base font-bold text-[#24211E]">
                  {book.author}
                </p>
              </div>

              <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-4 sm:p-5 text-base sm:text-lg text-[#24211E] leading-[1.9] font-reading">
                {book.shortDescription}
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#24211E] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#B51F28]" />
                  <span>التعريف بالكتاب</span>
                </h2>
                <p className="text-base sm:text-lg text-[#24211E]/90 leading-[2] font-reading">
                  {book.fullDescription}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#D9C9B5]">
                <h2 className="text-lg font-bold text-[#24211E] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#B51F28]" />
                  <span>بيانات الإصدار التمثيلية</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {infoRows.map((row) => (
                    <div
                      key={row.label}
                      className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/75 px-4 py-3 flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-[#6A5F55] font-medium">
                        {row.label}
                      </span>
                      <span className="font-bold text-[#24211E] text-left">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {book.toc.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-[#D9C9B5]">
                  <h2 className="text-lg font-bold text-[#24211E] flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#B51F28]" />
                    <span>فهرس الفصول النموذجي</span>
                  </h2>
                  <ul className="space-y-2">
                    {book.toc.map((chapter, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/60 px-4 py-2.5 text-sm sm:text-base font-reading text-[#24211E]"
                      >
                        {chapter}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#D9C9B5]">
            <h2 className="text-xl font-bold text-[#24211E]">
              مقالات ودراسات مرتبطة بالكتاب
            </h2>
            <Link
              href="/archive"
              className="text-xs font-bold text-[#B51F28] hover:underline inline-flex items-center gap-1"
            >
              <span>تصفح الأرشيف</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          {relatedArticles.length === 0 ? (
            <p className="text-sm text-[#6A5F55] py-4">
              لا توجد مقالات مرتبطة بهذا الكتاب حتى الآن.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {relatedArticles.map((item) => (
                <ArticleCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      </div>
    </PublicShell>
  );
}
