import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Library } from "lucide-react";
import { ArticleCard } from "@/components/ArticleCard";
import { FeaturedCarousel } from "@/components/FeaturedCarousel";
import { BookVolume } from "@/components/BookVolume";
import { EditorialImage } from "@/components/EditorialImage";
import {
  BotanicalCorner,
  EditorialDivider,
  ScrollReveal,
} from "@/components/EditorialDecor";
import {
  CATEGORIES,
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_SITE_NAME,
  OFFICIAL_SITE_URL,
} from "@/lib/constants";
import { getCachedHomeData } from "@/lib/public-cache";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

const CATEGORY_DOT_COLORS: Record<string, string> = {
  reviews: "bg-[#244C3B]",
  articles: "bg-[#76232C]",
  poetry: "bg-[#B96848]",
  stories: "bg-[#B89554]",
  opinions: "bg-[#76523B]",
};

export default async function HomePage() {
  const { featuredItems, latestItems, booksList } = await getCachedHomeData();

  const carouselIds = new Set(featuredItems.slice(0, 4).map((p) => p.id));
  const nonCarouselPubs = latestItems.filter((p) => !carouselIds.has(p.id));
  const latestPool = nonCarouselPubs.slice(0, 4);
  const latestLead = latestPool[0];
  const latestWide = latestPool[1];
  const latestPair = latestPool.slice(2, 4);
  const selectedBooks = booksList.slice(0, 4);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: OFFICIAL_SITE_NAME,
        url: OFFICIAL_SITE_URL,
        email: OFFICIAL_CONTACT_EMAIL,
      },
      {
        "@type": "WebSite",
        name: OFFICIAL_SITE_NAME,
        url: OFFICIAL_SITE_URL,
        inLanguage: "ar",
        potentialAction: {
          "@type": "SearchAction",
          target: `${OFFICIAL_SITE_URL}/archive?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
      <div className="space-y-10 sm:space-y-12 lg:space-y-14">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        {/* 1. Seamless Blended Atmospheric Editorial Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-[#FAF6EF] shadow-[0_14px_40px_rgba(40,36,33,0.07)] animate-editorial">
          {/* Full-height Right-to-Left Parchment & Manuscript Artwork Blend */}
          <div className="relative min-h-[380px] sm:min-h-[430px] lg:min-h-[450px] 2xl:min-h-[490px] flex flex-col justify-between">
            {/* Background Artwork anchored to Left (end side in RTL) */}
            <div
              aria-hidden="true"
              className="lg:absolute lg:inset-y-0 lg:left-0 lg:w-[60%] relative h-48 sm:h-64 lg:h-auto overflow-hidden bg-[#EFE2D1]"
            >
              <EditorialImage
                src="/images/editorial/hero-al-irshad-desk.jpg"
                alt="محبرة نحاسية وأقلام قصب ومجلدات علمية وتراثية فوق المكتب التحريري لموقع مجلة مليبار الرقمية"
                mode="fill"
                objectPosition="object-center"
                priority
                className="w-full h-full"
              />
              {/* Soft directional fade into #FAF6EF parchment */}
              <div className="hidden lg:block absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/55 to-transparent" />
              <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-[#FAF6EF] via-[#FAF6EF]/25 to-transparent" />
            </div>

            {/* Subtle watermark & botanical detail on parchment side */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute inset-y-0 right-0 w-[48%] editorial-lattice pointer-events-none opacity-80"
            />
            <BotanicalCorner className="hidden sm:block w-24 h-24 absolute -top-2 -right-2 opacity-80 animate-float-gentle" />

            {/* Editorial Copy Overlay Grid */}
            <div className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 items-center px-4 py-5 sm:px-9 sm:py-10 lg:px-12 xl:px-14">
              <div className="lg:col-span-7 xl:col-span-6 space-y-4 sm:space-y-5">
                {/* Refined Compact Identity Lockup (not oversized) */}
                <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[#D5BE94] bg-[#FFFDF9]/95 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-[#76232C]" />
                  <span className="text-xs sm:text-sm font-extrabold text-[#76232C]">
                    مجلة مليبار الرقمية
                  </span>
                  <span className="text-[#D5BE94]" aria-hidden="true">
                    |
                  </span>
                  <span className="text-xs font-bold text-[#244C3B]">
                    منصة المعرفة والأدب والفكر
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-[42px] xl:text-[46px] 2xl:text-[50px] font-extrabold text-[#282421] leading-[1.32] font-reading">
                  ذاكرةُ الفكر العربيّ{" "}
                  <span className="text-[#76232C] block sm:inline">
                    بين التراث والمعاصرة
                  </span>
                </h1>

                <p className="text-sm sm:text-base xl:text-lg text-[#5E5750] leading-[1.9] max-w-xl font-reading">
                  أرشيفٌ رقميٌّ رصين يجمع المقالات الفكرية، والبحوث المحققة، والقصائد، والمؤلفات في إخراج تحريريّ يليق بوقار الحرف العربي.
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/archive"
                    className="group min-h-[48px] px-7 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm sm:text-base font-bold hover:bg-[#5C1820] ring-2 ring-[#B89554]/50 shadow-[0_12px_26px_rgba(118,35,44,0.28)] transition-[transform,background-color] duration-150 hover:-translate-y-0.5 inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
                  >
                    <span>استكشف المحتوى</span>
                    <ArrowLeft className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1" />
                  </Link>

                  <Link
                    href="/books"
                    className="min-h-[48px] px-6 rounded-full border border-[#244C3B]/40 bg-[#FFFDF9]/95 text-sm font-bold text-[#244C3B] hover:bg-[#244C3B] hover:text-[#FAF6EF] transition-colors inline-flex items-center gap-2 shadow-xs"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>تصفح المكتبة</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Compact Heritage Discipline Discovery Strip at Base of Hero */}
            <div className="relative z-10 border-t border-[#D5BE94]/70 bg-[#EFE2D1]/85 md:bg-[#EFE2D1]/70 md:backdrop-blur-xs px-4 sm:px-8 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#76523B] shrink-0">
                  مسارات الأرشيف:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/archive?category=${cat.slug}`}
                      className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 px-3 py-1.5 min-[1024px]:py-1 rounded-full border border-[#D5BE94]/80 bg-[#FFFDF9]/90 hover:border-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF] text-xs font-bold text-[#282421] transition-colors"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-1.5 h-1.5 rounded-full ${
                          CATEGORY_DOT_COLORS[cat.slug] ?? "bg-[#76232C]"
                        }`}
                      />
                      <span>{cat.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Featured Editorial Spread (✦ اختيار التحرير ✦) */}
        <ScrollReveal>
          <section aria-label="اختيار التحرير" className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <EditorialDivider title="اختيار التحرير" />
              </div>
              <Link
                href="/archive?featured=1"
                className="shrink-0 inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 px-1 min-[1024px]:px-0 text-xs sm:text-sm font-bold text-[#76232C] hover:underline"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
            <FeaturedCarousel items={featuredItems} />
          </section>
        </ScrollReveal>

        {/* 3. Asymmetric Editorial Magazine Spread — Latest Writings (no duplicates of featured carousel) */}
        {latestPool.length > 0 && (
        <ScrollReveal delayMs={80}>
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-3 border-b border-[#D5BE94]/80">
              <div className="flex items-center gap-3">
                <span className="w-1.5 h-8 rounded-full bg-[#244C3B]" />
                <div>
                  <span className="block text-[11px] font-bold text-[#244C3B]">
                    إصدارات الأرشيف الأخيرة
                  </span>
                  <h2 className="text-xl sm:text-2xl xl:text-[28px] font-extrabold text-[#282421]">
                    أحدث المنشورات والكتابات
                  </h2>
                </div>
              </div>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 min-h-[44px] min-[1024px]:min-h-0 px-4 py-1.5 rounded-full border border-[#D5BE94] bg-[#EFE2D1]/50 text-xs sm:text-sm font-bold text-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF] hover:border-[#76232C] transition-colors"
              >
                <span>الأرشيف الكامل</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>

            {latestPool.length >= 4 && latestLead && latestWide ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Right Column (Start in RTL): Tall Forest-Accented Lead Feature */}
                <div className="lg:col-span-5 flex">
                  <ArticleCard item={latestLead} variant="featured-tall" />
                </div>

                {/* Left Column (End in RTL): Horizontal Feature + Asymmetric Pair */}
                <div className="lg:col-span-7 flex flex-col gap-6 justify-between">
                  <ArticleCard item={latestWide} variant="horizontal" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 flex-1">
                    {latestPair[0] && (
                      <ArticleCard item={latestPair[0]} variant="typographic" />
                    )}
                    {latestPair[1] && (
                      <ArticleCard item={latestPair[1]} variant="default" />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-6 items-stretch ${
                  latestPool.length === 1
                    ? "max-w-3xl"
                    : latestPool.length === 2
                      ? "md:grid-cols-2"
                      : "md:grid-cols-3"
                }`}
              >
                {latestPool.map((item) => (
                  <ArticleCard
                    key={item.id}
                    item={item}
                    variant={latestPool.length === 1 ? "horizontal" : "default"}
                  />
                ))}
              </div>
            )}
          </section>
        </ScrollReveal>
        )}

        {/* 4. Curated Hardcover Digital Library Cabinet */}
        <ScrollReveal delayMs={100}>
          <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-gradient-to-b from-[#EFE2D1]/90 via-[#F8EFE2] to-[#E9D7BF]/85 px-5 py-7 sm:px-8 sm:py-10 lg:px-10">
            <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -bottom-2 -left-2 rotate-180 opacity-60" />

            <div className="relative flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-7 border-b border-[#76523B]/20">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#76523B]">
                  <Library className="w-3.5 h-3.5 text-[#76232C]" />
                  <span>خزانة المؤلفات والإصدارات المحققة</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282421]">
                  مختارات من المكتبة
                </h2>
              </div>
              <Link
                href="/books"
                className="min-h-[42px] self-start sm:self-auto inline-flex items-center gap-2 px-5 rounded-full bg-[#244C3B] text-[#FAF6EF] text-xs sm:text-sm font-bold hover:bg-[#19362A] transition-colors shadow-xs"
              >
                <span>استعراض المكتبة الكاملة</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>

            {selectedBooks.length === 0 ? (
              <div className="relative py-10 px-6 rounded-xl border border-dashed border-[#76523B]/30 bg-[#FFFDF9]/70 text-center space-y-2">
                <p className="text-base font-extrabold text-[#76232C] font-reading">
                  لا توجد كتب منشورة في المكتبة حالياً.
                </p>
                <p className="text-xs sm:text-sm text-[#5E5750] max-w-md mx-auto leading-relaxed">
                  يجري إعداد المؤلفات والإصدارات لإضافتها إلى خزانة المكتبة قريباً.
                </p>
              </div>
            ) : (
              <div className="relative grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7 xl:gap-10 items-end">
                {selectedBooks.map((book, idx) => (
                  <Link
                    key={book.id}
                    href={`/books/${book.slug}`}
                    className="group block space-y-4 text-center"
                  >
                    <div className="px-1 sm:px-3">
                      <BookVolume book={book} index={idx} />
                    </div>
                    {/* Grounded walnut shelf rail beneath every pair/row */}
                    <div
                      aria-hidden="true"
                      className="library-shelf-ledge h-2.5 w-full rounded-full opacity-90"
                    />
                    <div className="space-y-1.5 pt-0.5">
                      <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-[#244C3B]">
                        <span>{book.publicationYear}</span>
                        {book.pagesCount && (
                          <>
                            <span className="text-[#B89554]">•</span>
                            <span className="text-[#77716A] font-medium">
                              {book.pagesCount}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base xl:text-lg font-extrabold text-[#282421] line-clamp-2 font-reading animated-underline inline-block group-hover:text-[#76232C]">
                        {book.title}
                      </h3>
                      <span className="block text-xs font-medium text-[#76523B]">
                        {book.author}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </ScrollReveal>
      </div>
  );
}
