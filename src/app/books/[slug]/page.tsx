import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, ChevronLeft, FileText, Layers } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { ShareButtons } from "@/components/ShareButtons";
import { BookVolume } from "@/components/BookVolume";
import { PageSkeleton } from "@/components/PageSkeleton";
import { MOCK_BOOKS } from "@/lib/mock-data";
import {
  getBookBySlug,
  getBooks,
  getRelatedArticlesForBook,
  getScholarProfile,
} from "@/lib/queries";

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
  let book = null;
  try {
    book = await getBookBySlug(decoded);
  } catch {
    book = MOCK_BOOKS.find((b) => b.slug === decoded) ?? null;
  }
  if (!book) return { title: "كتاب غير موجود" };
  return {
    title: book.title,
    description: book.shortDescription,
  };
}

async function BookContent({ slug }: { slug: string }) {
  await connection();
  const decoded = decodeURIComponent(slug);
  const book = await getBookBySlug(decoded);
  if (!book) {
    notFound();
  }

  const [profile, allBooks, relatedArticles] = await Promise.all([
    getScholarProfile(),
    getBooks({ includeDrafts: false, limit: 100 }),
    getRelatedArticlesForBook(book.id),
  ]);

  const foundIndex = allBooks.findIndex((b) => b.id === book.id);
  const bookIndex = foundIndex >= 0 ? foundIndex : 0;

  const infoRows = [
    { label: "إعداد / تأليف", value: book.author },
    { label: "سنة الإصدار", value: book.publicationYear },
    { label: "جهة النشر", value: book.publisher },
    { label: "عدد الصفحات", value: book.pagesCount },
    { label: "الطبعة", value: book.edition },
    { label: "التصنيف", value: book.isbn },
  ].filter((r) => Boolean(r.value));

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 animate-editorial">
        <nav
          aria-label="مسار التصفح"
          className="flex flex-wrap items-center gap-1.5 text-xs text-[#77716A] pb-3 border-b border-[#E3D8C9]"
        >
          <Link href="/" className="hover:text-[#76232C] transition-colors">
            الرئيسية
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          <Link href="/books" className="hover:text-[#76232C] transition-colors">
            المكتبة
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[#282421] line-clamp-1">{book.title}</span>
        </nav>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-[#D5BE94] bg-gradient-to-b from-[#EFE2D1]/85 via-[#F6EBDC] to-[#E6D4BA]/70 pt-8 pb-6 px-6 shadow-xs">
              <div className="max-w-[260px] mx-auto relative z-10">
                <BookVolume book={book} index={bookIndex} size="lg" />
              </div>
              <div
                aria-hidden="true"
                className="library-shelf-ledge h-3 w-[88%] mx-auto -mt-1.5 rounded-full relative z-0 opacity-90"
              />
            </div>

            <ShareButtons title={book.title} />

            <Link
              href="/books"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#76232C] hover:underline pt-1"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة إلى المكتبة</span>
            </Link>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3 pb-5 border-b border-[#E3D8C9]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#244C3B] text-[#FAF6EF] text-xs font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>بطاقة كتاب</span>
              </span>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#76232C] leading-snug font-reading">
                {book.title}
              </h1>

              <p className="text-sm sm:text-base font-bold text-[#77716A]">
                {book.author}
              </p>
            </div>

            <p className="text-base sm:text-lg text-[#282421] leading-[1.9] font-reading border-r-2 border-[#B89554] pr-4">
              {book.shortDescription}
            </p>

            <div className="space-y-2.5">
              <h2 className="text-base font-bold text-[#244C3B] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#76232C]" />
                <span>التعريف بالكتاب</span>
              </h2>
              <p className="text-base text-[#282421]/90 leading-[2] font-reading">
                {book.fullDescription}
              </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E3D8C9]">
              <h2 className="text-base font-bold text-[#244C3B] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#76232C]" />
                <span>بيانات النشر</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {infoRows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-lg border border-[#E3D8C9] bg-[#EFE2D1]/45 px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-[#77716A]">{row.label}</span>
                    <span className="font-bold text-[#282421] text-left">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {book.toc.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#E3D8C9]">
                <h2 className="text-base font-bold text-[#244C3B] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#76232C]" />
                  <span>محتويات الكتاب</span>
                </h2>
                <ul className="divide-y divide-[#E3D8C9] border-y border-[#E3D8C9]">
                  {book.toc.map((chapter, idx) => (
                    <li
                      key={idx}
                      className="py-2.5 text-sm sm:text-base font-reading text-[#282421]"
                    >
                      {chapter}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {relatedArticles.length > 0 && (
          <section className="pt-8 border-t border-[#E3D8C9] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#282421]">
                مقالات ودراسات مرتبطة بالكتاب
              </h2>
              <Link
                href="/archive"
                className="text-xs font-bold text-[#76232C] hover:underline inline-flex items-center gap-1"
              >
                <span>تصفح الأرشيف</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedArticles.map((item) => (
                <ArticleCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicShell>
  );
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BookContent slug={slug} />
    </Suspense>
  );
}
