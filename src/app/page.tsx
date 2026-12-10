import React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { FeaturedCarousel } from "@/components/FeaturedCarousel";
import { BookVolume } from "@/components/BookVolume";
import {
  BotanicalCorner,
  EditorialDivider,
  ScrollReveal,
} from "@/components/EditorialDecor";
import { MOCK_BOOKS, MOCK_PROFILE, MOCK_PUBLICATIONS } from "@/lib/mock-data";

export default function HomePage() {
  const profile = MOCK_PROFILE;
  const featuredItems = MOCK_PUBLICATIONS.filter((p) => p.heroFeatured);
  const latestLead = MOCK_PUBLICATIONS[5];
  const latestGrid = MOCK_PUBLICATIONS.slice(6, 9);
  const selectedBooks = MOCK_BOOKS.slice(0, 4);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-10 sm:space-y-12">
        {/* 1. Atmospheric Arabic Literary Hero */}
        <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94]/80 bg-gradient-to-bl from-[#FAF6EF] via-[#EFE2D1]/60 to-[#FAF6EF] px-5 py-7 sm:px-9 sm:py-10 editorial-lattice animate-editorial">
          <BotanicalCorner className="hidden sm:block w-24 h-24 absolute -top-2 -right-2 opacity-80 animate-float-gentle" />
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -bottom-2 -left-2 rotate-180 opacity-65" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#D5BE94] bg-[#FFFDF9]/90 text-xs font-bold text-[#244C3B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#B89554]" />
                <span>منصة المعرفة والأدب والبحث</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#76232C] leading-[1.3] font-reading">
                الإرشاد
                <span className="block text-xl sm:text-2xl font-bold text-[#282421] mt-1.5">
                  أرشيفٌ رقمي للمعرفة والأدب والفكر
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[#282421]/80 leading-[1.9] max-w-lg font-reading">
                مساحةٌ تحريرية تجمع المقالات الفكرية، والبحوث والدراسات، والشعر، والمؤلفات في إخراج عربي رصين.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href="/archive"
                  className="min-h-[44px] px-6 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] transition-all duration-200 hover:-translate-y-0.5 shadow-sm inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
                >
                  <span>استكشف الأرشيف</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/books"
                  className="min-h-[44px] px-5 rounded-full border border-[#244C3B]/40 bg-[#FFFDF9]/85 text-sm font-bold text-[#244C3B] hover:bg-[#244C3B] hover:text-[#FAF6EF] transition-colors inline-flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>المكتبة</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-xl border border-[#D5BE94] shadow-[0_14px_34px_rgba(40,36,33,0.14)] aspect-[16/10] bg-[#EFE2D1]">
                <img
                  src="/images/essay-qalam.jpg"
                  alt="القلم والمحبرة والكتاب المخطوط"
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 ring-1 ring-inset ring-[#B89554]/30 rounded-xl pointer-events-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Featured Publication Spread (✦ اختيار التحرير ✦) */}
        <ScrollReveal>
          <section aria-label="اختيار التحرير" className="space-y-5">
            <EditorialDivider title="اختيار التحرير" />
            <FeaturedCarousel items={featuredItems} />
          </section>
        </ScrollReveal>

        {/* 3. Latest Writings (Asymmetric Composition) */}
        <ScrollReveal delayMs={80}>
          <section className="space-y-6">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#D5BE94]/70">
              <div className="flex items-center gap-2.5">
                <span className="w-1.5 h-6 rounded-full bg-[#244C3B]" />
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#282421]">
                  أحدث الكتابات
                </h2>
              </div>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#76232C] hover:underline"
              >
                <span>الأرشيف الكامل</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>

            {latestLead && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Lead Asymmetric Feature */}
                <div className="lg:col-span-5 flex">
                  <ArticleCard item={latestLead} />
                </div>

                {/* Companion 3-item Literary Column/Grid */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-5">
                  {latestGrid.map((item) => (
                    <ArticleCard key={item.id} item={item} compact />
                  ))}
                </div>
              </div>
            )}
          </section>
        </ScrollReveal>

        {/* 4. Gilded Hardcover Books Showcase (مختارات من المكتبة) */}
        <ScrollReveal delayMs={100}>
          <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-gradient-to-b from-[#EFE2D1]/70 to-[#FAF6EF] px-5 py-7 sm:px-8 sm:py-9">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-[#D5BE94]/70">
              <div className="space-y-1">
                <span className="text-xs font-bold text-[#B96848]">
                  المؤلفات والإصدارات
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282421]">
                  مختارات من المكتبة
                </h2>
              </div>
              <Link
                href="/books"
                className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-2 px-5 rounded-full bg-[#244C3B] text-[#FAF6EF] text-xs sm:text-sm font-bold hover:bg-[#1A382B] transition-colors"
              >
                <span>استعراض المكتبة</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-7">
              {selectedBooks.map((book, idx) => (
                <Link
                  key={book.id}
                  href={`/books/${book.slug}`}
                  className="group block space-y-3 text-center"
                >
                  <BookVolume book={book} index={idx} />
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-bold text-[#282421] line-clamp-2 font-reading animated-underline inline-block group-hover:text-[#76232C]">
                      {book.title}
                    </h3>
                    <span className="block text-[11px] text-[#77716A]">
                      {book.publicationYear}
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
