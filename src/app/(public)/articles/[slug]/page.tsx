import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, Clock, Calendar, ChevronLeft, Feather } from "lucide-react";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ShareButtons } from "@/components/ShareButtons";
import { PublicationReaderActions } from "@/components/PublicationReaderActions";
import { ArticleCard } from "@/components/ArticleCard";
import { EditorialImage } from "@/components/EditorialImage";
import { BotanicalCorner } from "@/components/EditorialDecor";
import {
  getCategoryLabel,
  OFFICIAL_SITE_NAME,
  OFFICIAL_SITE_URL,
} from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import { sanitizeEditorialHtml } from "@/lib/html-sanitizer";
import {
  getCachedArchiveData,
  getCachedArticleDetailData,
  getCachedPublicationBySlug,
} from "@/lib/public-cache";

export async function generateStaticParams() {
  try {
    const { publications } = await getCachedArchiveData();
    if (publications.length > 0) {
      return publications.map((p) => ({ slug: p.slug }));
    }
  } catch {
    // Allow build-time fallback placeholder so runtime routes validate safely under Cache Components
  }
  return [{ slug: "__placeholder__" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  if (decoded === "__placeholder__") {
    return { title: "مادة غير موجودة" };
  }
  const article = await getCachedPublicationBySlug(decoded);
  if (!article) {
    return { title: "مادة غير موجودة" };
  }
  const canonicalUrl = `${OFFICIAL_SITE_URL}/articles/${encodeURIComponent(article.slug)}`;
  const ogImages = article.coverImage.trim()
    ? [{ url: article.coverImage.trim(), alt: article.title }]
    : [{ url: "/images/editorial/hero-al-irshad-desk.jpg", alt: article.title }];
  return {
    title: article.title,
    description: article.excerpt,
    alternates: {
      canonical: `/articles/${encodeURIComponent(article.slug)}`,
    },
    openGraph: {
      type: "article",
      title: article.title,
      description: article.excerpt,
      url: canonicalUrl,
      locale: "ar_AR",
      siteName: OFFICIAL_SITE_NAME,
      publishedTime: article.publishedAt || undefined,
      authors: article.authorName.trim() ? [article.authorName.trim()] : undefined,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
      images: ogImages.map((img) => img.url),
    },
  };
}

async function ArticleContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCachedArticleDetailData(slug);
  if (!data) {
    notFound();
  }

  const { article, adjacent, related, safeBook } = data;
  const { prev, next } = adjacent;
  const safeContentHtml = sanitizeEditorialHtml(article.contentHtml);

  const canonicalUrl = `${OFFICIAL_SITE_URL}/articles/${encodeURIComponent(article.slug)}`;
  const articleJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    inLanguage: "ar",
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    publisher: {
      "@type": "Organization",
      name: OFFICIAL_SITE_NAME,
      url: OFFICIAL_SITE_URL,
    },
    ...(article.authorName.trim()
      ? { author: { "@type": "Person", name: article.authorName.trim() } }
      : {}),
    ...(article.publishedAt.trim() ? { datePublished: article.publishedAt.trim() } : {}),
    ...(article.updatedAt.trim() ? { dateModified: article.updatedAt.trim() } : {}),
    ...(article.coverImage.trim()
      ? {
          image: article.coverImage.startsWith("http")
            ? article.coverImage
            : `${OFFICIAL_SITE_URL}${article.coverImage}`,
        }
      : {}),
  };

  return (
    <>
      <ReadingProgress />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <article className="space-y-6 lg:space-y-8">
          {/* Breadcrumbs */}
          <nav
            aria-label="مسار التصفح"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#77716A] pb-3 border-b border-[#E3D8C9]"
          >
            <Link href="/" className="hover:text-[#76232C] transition-colors">
              الرئيسية
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <Link href="/archive" className="hover:text-[#76232C] transition-colors">
              الأرشيف
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <Link
              href={`/archive?category=${article.category}`}
              className="hover:text-[#76232C] transition-colors font-bold text-[#244C3B]"
            >
              {getCategoryLabel(article.category)}
            </Link>
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[#282421] line-clamp-1">{article.title}</span>
          </nav>

          {/* Editorial Article Header — balanced so article text begins immediately above the fold */}
          <header className="relative overflow-hidden rounded-2xl border border-[#D5BE94]/80 bg-gradient-to-bl from-[#FAF6EF] via-[#EFE2D1]/50 to-[#FAF6EF] p-4 sm:p-6 lg:p-8 max-w-[1160px] mx-auto shadow-xs">
            <BotanicalCorner className="hidden sm:block w-14 h-14 absolute -top-1 -left-1 rotate-90 opacity-60" />

            <div
              className={
                Boolean(article.coverImage.trim())
                  ? "grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center"
                  : "space-y-4"
              }
            >
              <div
                className={
                  Boolean(article.coverImage.trim())
                    ? "lg:col-span-7 space-y-3.5"
                    : "space-y-3.5"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/archive?category=${article.category}`}
                    className="inline-block px-3 py-1 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold"
                  >
                    {getCategoryLabel(article.category)}
                  </Link>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#77716A]">
                    {Boolean(article.publishedAt.trim()) && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#B89554]" />
                        {formatArabicDate(article.publishedAt)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#244C3B]" />
                      {toArabicDigits(article.readingMinutes)} دقائق للقراءة
                    </span>
                  </div>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[2.05rem] font-extrabold text-[#76232C] leading-[1.4] font-reading">
                  {article.title}
                </h1>

                {Boolean(article.excerpt.trim()) && (
                  <p className="text-sm sm:text-base text-[#282421]/85 leading-[1.85] font-reading border-r-2 border-[#B89554] pr-4">
                    {article.excerpt}
                  </p>
                )}

                <PublicationReaderActions article={article} />
              </div>

              {Boolean(article.coverImage.trim()) && (
                <div className="lg:col-span-5 overflow-hidden rounded-xl border border-[#E3D8C9] aspect-[16/9] bg-[#FAF6EF] w-full">
                  <EditorialImage
                    src={article.coverImage}
                    alt={article.title}
                    mode="editorial"
                    priority
                    className="w-full h-full"
                  />
                </div>
              )}
            </div>
          </header>

          {/* 2-Column Reading Spread: Sidebar + Reading Column */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
            <aside className="lg:col-span-3 space-y-5 lg:sticky lg:top-24 order-2 lg:order-1 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E3D8C9] lg:pl-6">
              <div className="space-y-3 pb-4 border-b border-[#E3D8C9]">
                {Boolean(article.authorName.trim()) && (
                  <div className="flex items-center gap-3">
                    <div
                      aria-hidden="true"
                      className="w-11 h-11 rounded-lg border border-[#D5BE94] bg-gradient-to-br from-[#FAF6EF] to-[#EFE2D1] flex items-center justify-center text-[#76232C] shrink-0"
                    >
                      <Feather className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] text-[#77716A]">بقلم</span>
                      <h2 className="text-sm font-bold text-[#282421]">
                        {article.authorName}
                      </h2>
                    </div>
                  </div>
                )}

                <ShareButtons title={article.title} />
              </div>

              {article.tags.length > 0 && (
                <div className="space-y-2 pb-4 border-b border-[#E3D8C9]">
                  <h3 className="text-xs font-bold text-[#244C3B]">
                    الكلمات المفتاحية
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {article.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/archive?q=${encodeURIComponent(tag)}`}
                        className="min-h-[40px] min-[1024px]:min-h-0 inline-flex items-center px-3 min-[1024px]:px-2.5 py-1.5 min-[1024px]:py-1 rounded-full border border-[#E3D8C9] bg-[#EFE2D1]/45 text-[11px] text-[#282421] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {safeBook && (
                <Link
                  href={`/books/${safeBook.slug}`}
                  className="block p-3.5 rounded-xl border border-[#D5BE94] bg-[#EFE2D1]/45 hover:border-[#76232C] transition-colors space-y-2"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#76232C]">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>مرتبط بكتاب</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-16 rounded overflow-hidden border border-[#E3D8C9] bg-[#FAF6EF] shrink-0">
                      <EditorialImage
                        src={safeBook.coverImage}
                        alt={safeBook.title}
                        mode="contain"
                        className="w-full h-full"
                      />
                    </div>
                    <p className="min-w-0 text-xs font-bold text-[#282421] line-clamp-2 leading-snug">
                      {safeBook.title}
                    </p>
                  </div>
                </Link>
              )}

              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 text-xs font-bold text-[#76232C] hover:underline"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>العودة إلى الأرشيف</span>
              </Link>
            </aside>

            <div className="lg:col-span-9 order-1 lg:order-2">
              <div
                dir="rtl"
                className="editorial-prose max-w-[70ch] mx-auto"
                dangerouslySetInnerHTML={{ __html: safeContentHtml }}
              />

              {(prev || next) && (
                <nav
                  aria-label="المقال السابق والتالي"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10 pt-6 border-t border-[#E3D8C9]"
                >
                  {next ? (
                    <Link
                      href={`/articles/${next.slug}`}
                      className="group p-4 rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#76232C] transition-colors flex flex-col justify-between gap-1.5"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#244C3B]">
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>المادة التالية</span>
                      </span>
                      <h3 className="text-base font-bold text-[#282421] line-clamp-2 font-reading group-hover:text-[#76232C]">
                        {next.title}
                      </h3>
                    </Link>
                  ) : (
                    <div />
                  )}

                  {prev && (
                    <Link
                      href={`/articles/${prev.slug}`}
                      className="group p-4 rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#76232C] transition-colors flex flex-col justify-between gap-1.5 text-left"
                    >
                      <span className="inline-flex items-center justify-end gap-1.5 text-xs font-bold text-[#244C3B]">
                        <span>المادة السابقة</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                      <h3 className="text-base font-bold text-[#282421] line-clamp-2 font-reading group-hover:text-[#76232C]">
                        {prev.title}
                      </h3>
                    </Link>
                  )}
                </nav>
              )}
            </div>
          </div>

          {related.length > 0 && (
            <section className="pt-8 border-t border-[#E3D8C9] space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#282421]">
                  مقالات مشابهة
                </h2>
                <Link
                  href="/archive"
                  className="min-h-[44px] min-[1024px]:min-h-0 text-xs font-bold text-[#76232C] hover:underline inline-flex items-center gap-1"
                >
                  <span>تصفح الأرشيف</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {related.map((item) => (
                  <ArticleCard key={item.id} item={item} compact />
                ))}
              </div>
            </section>
          )}
        </article>
    </>
  );
}

function ArticleContentFallback() {
  return (
    <div className="space-y-6 lg:space-y-8 min-h-[85vh]" aria-hidden="true">
      <div className="h-5 w-60 rounded bg-[#EFE2D1]/45 animate-pulse" />
      <div className="h-[340px] sm:h-[380px] lg:h-[290px] rounded-2xl border border-[#E3D8C9] bg-[#EFE2D1]/40 max-w-[1160px] mx-auto animate-pulse" />
      <div className="space-y-3 max-w-[70ch] mx-auto">
        <div className="h-5 w-3/4 rounded bg-[#EFE2D1]/50 animate-pulse" />
        <div className="h-5 w-full rounded bg-[#EFE2D1]/40 animate-pulse" />
        <div className="h-5 w-5/6 rounded bg-[#EFE2D1]/40 animate-pulse" />
      </div>
    </div>
  );
}

export default function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<ArticleContentFallback />}>
      <ArticleContent params={params} />
    </Suspense>
  );
}
