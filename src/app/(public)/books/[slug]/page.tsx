import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ScrollText,
} from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { BookVolume } from "@/components/BookVolume";
import { EditorialImage } from "@/components/EditorialImage";
import {
  BotanicalCorner,
  ScrollReveal,
} from "@/components/EditorialDecor";
import {
  getCategoryLabel,
  OFFICIAL_SITE_NAME,
  OFFICIAL_SITE_URL,
} from "@/lib/constants";
import {
  getCachedBookBySlug,
  getCachedBookDetailData,
  getCachedBooksList,
} from "@/lib/public-cache";
import type { Publication } from "@/lib/types";

export async function generateStaticParams() {
  try {
    const books = await getCachedBooksList(100);
    if (books.length > 0) {
      return books.map((b) => ({ slug: b.slug }));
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
    return { title: "كتاب غير موجود" };
  }
  const book = await getCachedBookBySlug(decoded);
  if (!book) return { title: "كتاب غير موجود" };
  const canonicalPath = `/books/${encodeURIComponent(book.slug)}`;
  const ogImg = book.coverImage.trim() || "/images/editorial/banner-books-bindery.jpg";
  return {
    title: book.title,
    description: book.shortDescription,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "book",
      title: book.title,
      description: book.shortDescription,
      url: `${OFFICIAL_SITE_URL}${canonicalPath}`,
      locale: "ar_AR",
      siteName: OFFICIAL_SITE_NAME,
      images: [{ url: ogImg, alt: book.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: book.title,
      description: book.shortDescription,
      images: [ogImg],
    },
  };
}

function getContentBadgeClass(category: string): string {
  if (category === "reviews" || category === "opinions") {
    return "bg-[#244C3B] text-[#FAF6EF]";
  }
  return "bg-[#76232C] text-[#FAF6EF]";
}

function getReadActionLabel(category: string): string {
  switch (category) {
    case "poetry":
      return "قراءة القصيدة";
    case "reviews":
      return "قراءة المراجعة";
    case "stories":
      return "قراءة القصة";
    case "opinions":
      return "قراءة الرأي";
    default:
      return "قراءة المقالة";
  }
}

function getVariedImageAspect(index: number, total: number): string {
  if (total === 1) return "aspect-[16/10]";
  if (total === 2) {
    return index === 0 ? "aspect-[16/9]" : "aspect-[16/10]";
  }
  const mod = index % 3;
  if (mod === 0) return "aspect-[16/10]";
  if (mod === 1) return "aspect-[2/1]";
  return "aspect-[16/9]";
}

function BookContentCard({
  item,
  index,
  total,
}: {
  item: Publication;
  index: number;
  total: number;
}) {
  const hasCover = Boolean(item.coverImage.trim());
  const isSingle = total === 1 && hasCover;
  const imageAspect = getVariedImageAspect(index, total);

  return (
    <article
      className={`group rounded-2xl border border-[#D5BE94]/85 bg-[#FFFDF9] hover:border-[#B89554] overflow-hidden shadow-[0_8px_24px_rgba(40,36,33,0.05)] hover:-translate-y-1 hover:shadow-[0_18px_36px_rgba(40,36,33,0.1)] transition-[transform,border-color] duration-200 flex ${
        isSingle ? "flex-col md:flex-row" : "flex-col justify-between"
      }`}
    >
      {hasCover ? (
        <Link
          href={`/articles/${item.slug}`}
          prefetch={false}
          className={`relative block overflow-hidden bg-[#FAF6EF] shrink-0 ${
            isSingle
              ? "md:w-[46%] aspect-[16/10] md:aspect-auto md:min-h-[260px]"
              : `m-3 mb-0 rounded-xl border border-[#E3D8C9] ${imageAspect}`
          }`}
        >
          <EditorialImage
            src={item.coverImage}
            alt={item.title}
            mode="editorial"
            className="w-full h-full transition-transform duration-300 group-hover:scale-105"
          />
          <span
            className={`absolute top-2.5 right-2.5 px-3 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${getContentBadgeClass(
              item.category
            )}`}
          >
            {getCategoryLabel(item.category)}
          </span>
        </Link>
      ) : (
        <div className="px-5 pt-5 flex justify-center">
          <span
            className={`px-3 py-0.5 rounded-full text-[11px] font-bold shadow-xs ${getContentBadgeClass(
              item.category
            )}`}
          >
            {getCategoryLabel(item.category)}
          </span>
        </div>
      )}

      <div
        className={`p-5 flex flex-col justify-between gap-4 flex-1 ${
          isSingle ? "sm:p-7 text-right" : "text-center"
        }`}
      >
        <div className="space-y-2">
          <h3 className="text-lg sm:text-xl font-extrabold text-[#76232C] leading-snug font-reading line-clamp-2">
            <Link
              href={`/articles/${item.slug}`}
              prefetch={false}
              className="animated-underline hover:text-[#5C1820]"
            >
              {item.title}
            </Link>
          </h3>
          <p className="text-xs sm:text-sm text-[#5E5750] leading-[1.8] line-clamp-3 font-reading">
            {item.excerpt}
          </p>
        </div>

        <div
          className={`pt-3 border-t border-[#E3D8C9]/80 flex items-center ${
            isSingle ? "justify-start" : "justify-center"
          }`}
        >
          <Link
            href={`/articles/${item.slug}`}
            className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 px-2 min-[1024px]:px-0 text-xs sm:text-sm font-bold text-[#76232C] transition-colors duration-150"
          >
            <span>{getReadActionLabel(item.category)}</span>
            <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-1" />
          </Link>
        </div>
      </div>
    </article>
  );
}

async function BookContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCachedBookDetailData(slug);
  if (!data) {
    notFound();
  }

  const { book, bookIndex, bookContents, topicalRelated } = data;

  return (
      <div className="space-y-12 sm:space-y-14 animate-editorial">
        {/* Minimal Breadcrumbs */}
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

        {/* Book Hero Showcase — Cover on Right (Top on Mobile), Title/Author/Intro on Left */}
        <section className="relative overflow-hidden rounded-3xl border border-[#D5BE94] bg-gradient-to-bl from-[#FAF6EF] via-[#EFE2D1]/55 to-[#FAF6EF] shadow-[0_16px_42px_rgba(40,36,33,0.07)]">
          {/* Subtle Lattice Watermark on Right & Atmospheric Parchment Quill Artwork on Left */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-1/2 editorial-lattice opacity-65 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="hidden lg:block absolute inset-y-0 left-0 w-[44%] pointer-events-none overflow-hidden editorial-lattice opacity-40"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-[#FAF6EF]/35 via-[#FAF6EF]/75 to-[#FAF6EF]" />
          </div>
          <BotanicalCorner className="hidden sm:block w-24 h-24 absolute -top-2 -right-2 opacity-75 animate-float-gentle" />
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -bottom-2 -left-2 rotate-180 opacity-60" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center px-5 py-8 sm:px-10 sm:py-12 xl:px-14">
            {/* RIGHT SIDE (Start in RTL) / TOP ON MOBILE: Elevated 3D Book Presentation */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center">
              <div className="relative w-full max-w-[300px] sm:max-w-[330px] pt-7 pb-3 px-6 flex flex-col items-center">
                {/* Soft Arch Backdrop */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-4 top-0 bottom-4 rounded-t-full bg-gradient-to-b from-[#EFE2D1]/95 via-[#F7EFE4]/70 to-transparent border-t border-x border-[#D5BE94]/50 pointer-events-none"
                />

                <div className="relative z-10 w-full max-w-[230px] sm:max-w-[255px] group">
                  <BookVolume
                    book={book}
                    index={bookIndex}
                    size="lg"
                    showYear={false}
                    priority
                  />
                </div>

                {/* Parchment / Stone Pedestal Slab */}
                <div
                  aria-hidden="true"
                  className="relative z-0 w-[92%] max-w-[285px] h-4 -mt-1.5 rounded-sm bg-gradient-to-b from-[#E5D3B8] via-[#CEB795] to-[#B69A72] border border-[#B89554]/50 shadow-[0_14px_26px_rgba(40,36,33,0.18)]"
                />
              </div>
            </div>

            {/* LEFT SIDE (End in RTL) / BELOW COVER ON MOBILE: Simplified Identity & Intro */}
            <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-right space-y-4 sm:space-y-5">
              <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#244C3B] text-[#FAF6EF] text-xs font-bold shadow-xs">
                <BookOpen className="w-3.5 h-3.5 text-[#DFC79A]" />
                <span>كتاب</span>
              </span>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#76232C] leading-[1.32] font-reading">
                  {book.title}
                </h1>
                <p className="text-base sm:text-lg font-bold text-[#76523B]">
                  {book.author}
                </p>
              </div>

              <div
                aria-hidden="true"
                className="flex items-center gap-3 w-40 justify-center lg:justify-start opacity-80"
              >
                <span className="h-px flex-1 bg-gradient-to-l from-[#B89554] to-transparent" />
                <span className="text-[#B89554] text-xs">✦</span>
                <span className="h-px flex-1 bg-gradient-to-r from-[#B89554] to-transparent" />
              </div>

              <p className="text-base sm:text-lg text-[#282421]/85 leading-[1.95] max-w-xl font-reading">
                {book.shortDescription}
              </p>

              <div className="pt-2">
                <a
                  href="#book-contents"
                  className="group min-h-[48px] px-7 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm sm:text-base font-bold hover:bg-[#5C1820] ring-2 ring-[#B89554]/45 shadow-[0_12px_26px_rgba(118,35,44,0.24)] transition-[transform,background-color] duration-150 hover:-translate-y-0.5 inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>استكشف محتويات الكتاب</span>
                  <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Book Contents Section (محتويات الكتاب) — Most Important */}
        <ScrollReveal>
          <section
            id="book-contents"
            aria-label="محتويات الكتاب"
            className="scroll-mt-24 space-y-7"
          >
            <div className="flex items-center gap-4 sm:gap-6">
              <span className="h-px flex-1 bg-gradient-to-l from-[#B89554]/80 to-transparent" />
              <div className="text-center space-y-1 shrink-0">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#76232C] font-reading">
                  محتويات الكتاب
                </h2>
              </div>
              <span className="h-px flex-1 bg-gradient-to-r from-[#B89554]/80 to-transparent" />
            </div>

            {bookContents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D5BE94] bg-[#EFE2D1]/40 px-6 py-12 text-center space-y-3">
                <ScrollText className="w-8 h-8 text-[#B89554] mx-auto" />
                <p className="text-base sm:text-lg font-bold text-[#282421] font-reading">
                  لم تُضف مواد أو فصول منشورة لهذا الكتاب بعد
                </p>
                <p className="text-xs sm:text-sm text-[#77716A] max-w-md mx-auto">
                  ستظهر المقالات والبحوث والقصائد المندرجة ضمن هذا الكتاب هنا فور ربطها ونشرها في الأرشيف.
                </p>
                <div className="pt-1">
                  <Link
                    href="/archive"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#76232C] hover:underline"
                  >
                    <span>استعراض الأرشيف الكامل</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <div
                className={`grid gap-6 items-stretch ${
                  bookContents.length === 1
                    ? "grid-cols-1 max-w-4xl mx-auto"
                    : bookContents.length === 2
                      ? "grid-cols-1 md:grid-cols-2"
                      : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                }`}
              >
                {bookContents.map((item, idx) => (
                  <BookContentCard
                    key={item.id}
                    item={item}
                    index={idx}
                    total={bookContents.length}
                  />
                ))}
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* Related Publications Section (موضوعات ذات صلة) */}
        {topicalRelated.length > 0 && (
          <ScrollReveal delayMs={80}>
            <section aria-label="موضوعات ذات صلة" className="space-y-6 pt-4">
              <div className="flex items-center gap-4 sm:gap-6">
                <span className="h-px flex-1 bg-gradient-to-l from-[#D5BE94] to-transparent" />
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#282421] font-reading inline-flex items-center gap-2 shrink-0">
                  <span className="text-[#B89554] text-sm">✦</span>
                  <span>موضوعات ذات صلة</span>
                  <span className="text-[#B89554] text-sm">✦</span>
                </h2>
                <span className="h-px flex-1 bg-gradient-to-r from-[#D5BE94] to-transparent" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {topicalRelated.map((item, idx) => (
                  <div
                    key={item.id}
                    className={
                      idx === 0 ? "sm:col-span-2 lg:col-span-1 flex" : "flex"
                    }
                  >
                    <div className="w-full">
                      <ArticleCard
                        item={item}
                        variant={idx === 0 ? "featured-tall" : "default"}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Quiet Return Link */}
        <div className="pt-2 flex items-center justify-between border-t border-[#E3D8C9] text-xs font-bold">
          <Link
            href="/books"
            className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 text-[#76232C] hover:underline py-2"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة إلى المكتبة</span>
          </Link>
          <Link
            href="/archive"
            className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 text-[#244C3B] hover:underline py-2"
          >
            <span>تصفح جميع المنشورات</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
  );
}

function BookContentFallback() {
  return (
    <div className="space-y-12 min-h-[85vh]" aria-hidden="true">
      <div className="h-[440px] lg:h-[470px] rounded-3xl border border-[#E3D8C9] bg-[#EFE2D1]/40 animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2].map((i) => (
          <div key={i} className="h-80 rounded-2xl border border-[#E3D8C9] bg-[#EFE2D1]/30 animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default function BookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<BookContentFallback />}>
      <BookContent params={params} />
    </Suspense>
  );
}
