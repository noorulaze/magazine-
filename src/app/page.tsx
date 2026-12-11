import React, { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, BookOpen, Library, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { FeaturedCarousel } from "@/components/FeaturedCarousel";
import { BookVolume } from "@/components/BookVolume";
import { EditorialImage } from "@/components/EditorialImage";
import { PageSkeleton } from "@/components/PageSkeleton";
import {
  BotanicalCorner,
  EditorialDivider,
  ScrollReveal,
} from "@/components/EditorialDecor";
import { CATEGORIES } from "@/lib/constants";
import { toArabicDigits } from "@/lib/format";
import {
  getBooks,
  getHeroPublications,
  getScholarProfile,
  queryPublications,
} from "@/lib/queries";

const CATEGORY_DOT_COLORS: Record<string, string> = {
  articles: "bg-[#76232C]",
  essays: "bg-[#244C3B]",
  research: "bg-[#244C3B]",
  poetry: "bg-[#B96848]",
  reviews: "bg-[#B96848]",
  publications: "bg-[#B89554]",
  books: "bg-[#76523B]",
};

async function HomeContent() {
  await connection();
  const [profile, featuredItems, latestRes, booksList] = await Promise.all([
    getScholarProfile(),
    getHeroPublications(5),
    queryPublications({ status: "published", page: 1, pageSize: 20 }),
    getBooks({ includeDrafts: false, limit: 20 }),
  ]);

  const heroIds = new Set(featuredItems.map((p) => p.id));
  const nonHeroPubs = latestRes.items.filter((p) => !heroIds.has(p.id));
  const latestPool = nonHeroPubs.length >= 4 ? nonHeroPubs : latestRes.items;
  const latestLead = latestPool[0];
  const latestWide = latestPool[1];
  const latestPair = latestPool.slice(2, 4);
  const selectedBooks = booksList.slice(0, 4);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-10 sm:space-y-12 lg:space-y-14">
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
                src="/images/essay-qalam.jpg"
                alt="القلم والمحبرة والمخطوط العربي"
                priority
                className="w-full h-full object-cover object-center"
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
                    الإرشاد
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

              {/* Subtle Editorial Index Capsule hovering over bottom-left scene on wide desktop */}
              <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 justify-end self-end pt-6">
                <div className="rounded-xl border border-[#D5BE94]/80 bg-[#FAF6EF]/90 backdrop-blur-sm px-4 py-2.5 shadow-sm flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5 text-[#76232C] font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-[#B89554]" />
                    <span>{toArabicDigits(latestRes.total)} مادة منشورة</span>
                  </div>
                  <span className="h-3.5 w-px bg-[#D5BE94]" aria-hidden="true" />
                  <div className="flex items-center gap-1.5 text-[#244C3B] font-bold">
                    <Library className="w-3.5 h-3.5" />
                    <span>{toArabicDigits(booksList.length)} إصدارات محققة</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Compact Heritage Discipline Discovery Strip at Base of Hero */}
            <div className="relative z-10 border-t border-[#D5BE94]/70 bg-[#EFE2D1]/70 backdrop-blur-xs px-4 sm:px-8 py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-[#76523B] shrink-0">
                  مسارات الأرشيف:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={cat.slug === "books" ? "/books" : `/archive?category=${cat.slug}`}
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

        {/* 3. Asymmetric Editorial Magazine Spread — Latest Writings */}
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

            {latestLead && latestWide && (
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
            )}
          </section>
        </ScrollReveal>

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
          </section>
        </ScrollReveal>
      </div>
    </PublicShell>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HomeContent />
    </Suspense>
  );
}
