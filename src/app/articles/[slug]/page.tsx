import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight, BookOpen, Clock, Calendar } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ShareButtons } from "@/components/ShareButtons";
import { ArticleCard } from "@/components/ArticleCard";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import {
  getAdjacentPublications,
  getBookById,
  getPublicationBySlug,
  getRelatedPublications,
  getScholarProfile,
} from "@/lib/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const article = await getPublicationBySlug(slug);
  if (!article) {
    return { title: "مقال غير موجود" };
  }
  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      type: "article",
      images: article.coverImage ? [article.coverImage] : undefined,
    },
  };
}

async function ArticleDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const { slug } = await params;
  const article = await getPublicationBySlug(slug);
  if (!article) {
    notFound();
  }

  const profile = await getScholarProfile();
  const { prev, next } = await getAdjacentPublications(article.publishedAt, article.id);
  const related = await getRelatedPublications(article.category, article.id, 3);
  const linkedBook = article.bookId ? await getBookById(article.bookId) : null;

  return (
    <>
      <ReadingProgress />
      <PublicShell profile={profile}>
        <article className="space-y-8 animate-editorial">
          {/* Wide Hero Cover Container (TURUQ Reading Style) */}
          <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-3 sm:p-5">
            <div className="overflow-hidden rounded-xl border border-[#D9C9B5]/80 aspect-[16/9] sm:aspect-[21/10] bg-[#F1E5D6]">
              <img
                src={article.coverImage}
                alt={article.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* 2-Column Reading Spread: Author & Tools Sidebar + Naskh Reading Body */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
            {/* Sidebar (Start / Right in RTL) */}
            <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-20 order-2 lg:order-1">
              <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 text-center space-y-3.5">
                <img
                  src={profile.portraitUrl}
                  alt={article.authorName}
                  className="w-16 h-16 rounded-full object-cover mx-auto border border-[#D9C9B5]"
                />
                <div>
                  <span className="text-[11px] text-[#6A5F55]">بقلم</span>
                  <h2 className="text-base font-bold text-[#24211E] mt-0.5">
                    {article.authorName}
                  </h2>
                  <p className="text-xs text-[#6A5F55] mt-1 line-clamp-2">
                    {profile.title}
                  </p>
                </div>

                <Link
                  href="/about"
                  className="block w-full py-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
                >
                  السيرة العلمية
                </Link>

                <div className="pt-2 border-t border-[#D9C9B5]">
                  <ShareButtons title={article.title} />
                </div>
              </div>

              {article.tags.length > 0 && (
                <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 space-y-2.5">
                  <h3 className="text-xs font-bold text-[#6A5F55]">الوسوم</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {article.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/archive?q=${encodeURIComponent(tag)}`}
                        className="px-2.5 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-[11px] text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {linkedBook && (
                <Link
                  href={`/books/${linkedBook.slug}`}
                  className="block rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 hover:border-[#B51F28] transition-colors space-y-2"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#B51F28]">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>مرتبط بكتاب</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={linkedBook.coverImage}
                      alt={linkedBook.title}
                      className="w-12 h-16 rounded object-cover border border-[#D9C9B5] shrink-0"
                    />
                    <p className="text-xs font-bold text-[#24211E] line-clamp-2 leading-snug">
                      {linkedBook.title}
                    </p>
                  </div>
                </Link>
              )}
            </aside>

            {/* Main Article Column */}
            <div className="lg:col-span-9 order-1 lg:order-2">
              <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-9 lg:p-12">
                {/* Article Header Metadata */}
                <header className="space-y-4 pb-6 mb-7 border-b border-[#D9C9B5]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={`/archive?category=${article.category}`}
                      className="inline-block px-3 py-1 rounded border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28]"
                    >
                      {getCategoryLabel(article.category)}
                    </Link>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#6A5F55]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatArabicDate(article.publishedAt)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        {toArabicDigits(article.readingMinutes)} دقائق للقراءة
                      </span>
                    </div>
                  </div>

                  <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold text-[#B51F28] leading-[1.4] font-reading">
                    {article.title}
                  </h1>

                  {/* TURUQ-style Framed Lead Excerpt Box */}
                  <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-4 sm:p-5 text-base sm:text-lg text-[#24211E] leading-[1.9] font-reading">
                    {article.excerpt}
                  </div>
                </header>

                {/* Article Rich HTML Content in Noto Naskh Arabic */}
                <div
                  className="editorial-prose max-w-[70ch] mx-auto"
                  dangerouslySetInnerHTML={{ __html: article.contentHtml }}
                />
              </div>

              {/* Previous / Next Article Navigation */}
              {(prev || next) && (
                <nav
                  aria-label="المقال السابق والتالي"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6"
                >
                  {next ? (
                    <Link
                      href={`/articles/${next.slug}`}
                      className="group rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-5 hover:border-[#B51F28] transition-colors flex flex-col justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6A5F55]">
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>المقال التالي</span>
                      </span>
                      <h3 className="text-base font-bold text-[#B51F28] line-clamp-2 font-reading group-hover:underline">
                        {next.title}
                      </h3>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {prev && (
                    <Link
                      href={`/articles/${prev.slug}`}
                      className="group rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 sm:p-5 hover:border-[#B51F28] transition-colors flex flex-col justify-between gap-2 text-left"
                    >
                      <span className="inline-flex items-center justify-end gap-1.5 text-xs font-bold text-[#6A5F55]">
                        <span>المقال السابق</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-base font-bold text-[#B51F28] line-clamp-2 font-reading group-hover:underline">
                        {prev.title}
                      </h3>
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </div>

          {/* Related Publications */}
          {related.length > 0 && (
            <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#D9C9B5]">
                <h2 className="text-xl font-bold text-[#24211E]">
                  مواد ذات صلة
                </h2>
                <Link
                  href="/archive"
                  className="text-xs font-bold text-[#B51F28] hover:underline inline-flex items-center gap-1"
                >
                  <span>تصفح الأرشيف</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {related.map((item) => (
                  <ArticleCard key={item.id} item={item} compact />
                ))}
              </div>
            </section>
          )}
        </article>
      </PublicShell>
    </>
  );
}

export default function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ArticleDetailContent params={params} />
    </Suspense>
  );
}
