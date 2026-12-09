import React, { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { HeroSlider } from "@/components/HeroSlider";
import { ArticleCard } from "@/components/ArticleCard";
import { HomeArchiveSection } from "@/components/HomeArchiveSection";
import { NewsletterCard } from "@/components/NewsletterCard";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate } from "@/lib/format";
import {
  getBooks,
  getFeaturedPublications,
  getHeroPublications,
  getLatestPublications,
  getScholarProfile,
  queryPublications,
} from "@/lib/queries";

async function HomeContent() {
  await connection();

  const profile = await getScholarProfile();
  const heroItems = await getHeroPublications(5);
  const featuredItems = await getFeaturedPublications(4);
  const latestItems = await getLatestPublications(4);
  const archiveItems = (await queryPublications({ page: 1, pageSize: 12 })).items;
  const books = await getBooks({ limit: 3 });

  const leadLatest = latestItems[0];
  const sideLatest = latestItems.slice(1, 4);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 sm:space-y-10 animate-editorial">
        {/* Editorial Masthead & Scholarly Introduction */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <Link
                href="/about"
                className="shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[#D9C9B5] bg-[#F1E5D6]"
              >
                <img
                  src={profile.portraitUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#B51F28]">
                    أرشيف الإرشاد الأدبي والفكري
                  </span>
                  <span className="text-xs text-[#6A5F55]">•</span>
                  <span className="text-xs text-[#6A5F55]">{profile.name}</span>
                </div>
                <p className="text-sm sm:text-base text-[#24211E] font-reading leading-relaxed max-w-2xl">
                  {profile.tagline} — مساحةٌ معرفية تحفظ المقالات والبحوث والقصائد والمؤلفات في صياغةٍ تحريرية رصينة.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/about"
                className="px-4 py-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
              >
                السيرة العلمية
              </Link>
              <Link
                href="/archive"
                className="px-4 py-2 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F] transition-colors inline-flex items-center gap-1.5"
              >
                <span>دخول الأرشيف</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </section>

        {/* 1. Hero Featured Slider */}
        <HeroSlider items={heroItems} />

        {/* 2. Featured Writings Grid */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7">
          <div className="flex items-center justify-between gap-4 pb-5 mb-5 border-b border-[#D9C9B5]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#24211E]">
              مقالات وكتابات مختارة
            </h2>
            <Link
              href="/archive?featured=1"
              aria-label="عرض جميع المختارات"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B51F28] hover:underline"
            >
              <span>المزيد</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredItems.map((item) => (
              <ArticleCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* 3. Exclusive Books & Editions Showcase (TURUQ Fanned Cover Trio) */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded border border-[#D9C9B5] bg-[#F8EBDD] text-[#6A5F55]">
                المؤلفات والإصدارات
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#24211E] leading-[1.3]">
                تصفح الإصدارات
                <br />
                والكتب المؤرشفة
              </h2>
              <p className="text-sm text-[#6A5F55] leading-relaxed">
                مجموعة الأعمال المطبوعة والدراسات المنهجية مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل كتاب.
              </p>
              <div className="pt-2">
                <Link
                  href="/books"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#B51F28] text-[#F8EBDD] text-sm font-bold hover:bg-[#96171F] transition-colors"
                >
                  <span>عرض الكتب</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 flex items-center justify-center">
              {books.length === 0 ? (
                <div className="w-full py-12 text-center rounded-xl border border-dashed border-[#D9C9B5] bg-[#F8EBDD]/60 text-sm text-[#6A5F55]">
                  لا توجد كتب مضافة بعد. يمكن إضافتها من لوحة الإدارة.
                </div>
              ) : (
                <div className="flex items-end justify-center gap-2.5 sm:gap-5 py-2 w-full">
                  {books.map((book, idx) => {
                    const isCenter = books.length === 3 ? idx === 1 : idx === 0;
                    return (
                      <Link
                        key={book.id}
                        href={`/books/${book.slug}`}
                        title={book.title}
                        className={`group block rounded-xl overflow-hidden border border-[#D9C9B5] bg-[#F8EBDD] transition-transform duration-300 hover:-translate-y-2 ${
                          isCenter
                            ? "w-32 sm:w-48 z-10 shadow-[0_18px_35px_rgba(36,33,30,0.18)]"
                            : "w-24 sm:w-40 opacity-95 shadow-[0_10px_22px_rgba(36,33,30,0.12)]"
                        }`}
                      >
                        <div className="aspect-[3/4] relative">
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#181512]/90 via-[#181512]/55 to-transparent p-2.5 pt-8">
                            <p className="text-[11px] sm:text-xs font-bold text-[#F8EBDD] line-clamp-2 font-reading leading-snug">
                              {book.title}
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 4. Latest Publications Bento Grid */}
        {leadLatest && (
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7">
            <div className="flex items-center justify-between gap-4 pb-5 mb-5 border-b border-[#D9C9B5]">
              <h2 className="text-xl sm:text-2xl font-bold text-[#24211E]">
                أحدث المنشورات
              </h2>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#B51F28] hover:underline"
              >
                <span>جميع المنشورات</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Primary Latest Card */}
              <article className="lg:col-span-7 group rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/65 p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#B51F28]/65 transition-colors">
                <div className="space-y-4">
                  <Link
                    href={`/articles/${leadLatest.slug}`}
                    className="block overflow-hidden rounded-xl border border-[#D9C9B5] aspect-[16/10] bg-[#F1E5D6]"
                  >
                    <img
                      src={leadLatest.coverImage}
                      alt={leadLatest.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>
                  <div className="space-y-2.5">
                    <span className="inline-block px-2 py-0.5 text-[11px] rounded border border-[#D9C9B5] bg-[#FBF3EA] text-[#6A5F55]">
                      {getCategoryLabel(leadLatest.category)}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#B51F28] leading-snug font-reading group-hover:underline">
                      <Link href={`/articles/${leadLatest.slug}`}>
                        {leadLatest.title}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#24211E]/80 leading-relaxed line-clamp-3">
                      {leadLatest.excerpt}
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#D9C9B5]/80 flex items-center justify-between text-xs text-[#6A5F55]">
                  <span>
                    {leadLatest.authorName} | {formatArabicDate(leadLatest.publishedAt)}
                  </span>
                  <Link
                    href={`/articles/${leadLatest.slug}`}
                    className="font-bold text-[#B51F28] inline-flex items-center gap-1"
                  >
                    <span>اقرأ المقال</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>

              {/* Stacked Compact Cards */}
              <div className="lg:col-span-5 flex flex-col gap-4 justify-between">
                {sideLatest.map((item) => (
                  <Link
                    key={item.id}
                    href={`/articles/${item.slug}`}
                    className="group flex gap-4 p-3.5 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/65 hover:bg-[#F8EBDD] hover:border-[#B51F28]/65 transition-all flex-1 items-center"
                  >
                    <div className="w-24 h-24 sm:w-28 sm:h-24 rounded-lg overflow-hidden border border-[#D9C9B5] shrink-0 bg-[#F1E5D6]">
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                      <span className="self-start inline-block px-2 py-0.5 text-[10px] rounded border border-[#D9C9B5] bg-[#FBF3EA] text-[#6A5F55]">
                        {getCategoryLabel(item.category)}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-[#B51F28] leading-snug line-clamp-2 font-reading group-hover:underline">
                        {item.title}
                      </h3>
                      <div className="flex items-center justify-between text-[11px] text-[#6A5F55]">
                        <span className="truncate">{item.authorName}</span>
                        <span className="shrink-0">
                          {formatArabicDate(item.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. Interactive Literary Archive Timeline */}
        <HomeArchiveSection items={archiveItems} />

        {/* 6. About Usthad (TURUQ About Spread + Dark Spotlight Card) */}
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-7 flex flex-col justify-between gap-5">
              <div className="flex items-center gap-4">
                <img
                  src={profile.portraitUrl}
                  alt={profile.name}
                  className="w-20 h-24 rounded-xl object-cover border border-[#D9C9B5]"
                />
                <div>
                  <span className="text-xs font-bold text-[#B51F28]">عن الأستاذ</span>
                  <h2 className="text-xl sm:text-2xl font-bold text-[#24211E] mt-1 font-reading">
                    {profile.name}
                  </h2>
                  <p className="text-xs text-[#6A5F55] mt-1">{profile.title}</p>
                </div>
              </div>

              <blockquote className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-4 text-sm sm:text-base text-[#24211E] leading-relaxed font-reading">
                «{profile.shortBio}»
              </blockquote>

              <div className="pt-2 border-t border-[#D9C9B5] flex items-center justify-between text-xs">
                <span className="text-[#6A5F55]">النشاط العلمي والأدبي</span>
                <Link
                  href="/about"
                  className="font-bold text-[#B51F28] inline-flex items-center gap-1 hover:underline"
                >
                  <span>السيرة الكاملة</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-[#24211E] tracking-wide">
                  التكوين العلمي والإسهام الأدبي
                </h3>
                <p className="text-sm sm:text-base text-[#24211E]/90 leading-[1.95] font-reading">
                  {profile.education}
                </p>
                <p className="text-sm sm:text-base text-[#24211E]/85 leading-[1.95] font-reading">
                  {profile.literaryContributions}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#D9C9B5]">
                {profile.milestones.slice(0, 2).map((m, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-3.5"
                  >
                    <span className="text-xs font-bold text-[#B51F28]">
                      {m.year}
                    </span>
                    <h4 className="text-sm font-bold text-[#24211E] mt-0.5">
                      {m.title}
                    </h4>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Dark Spotlight Card inspired by TURUQ About */}
          <div className="rounded-2xl bg-[#181512] text-[#F8EBDD] p-6 sm:p-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2.5 max-w-2xl">
                <h3 className="text-2xl sm:text-3xl font-extrabold font-reading">
                  منصة الإرشاد — حفظ التراث الفكري وإتاحة المعرفة
                </h3>
                <p className="text-sm text-[#F8EBDD]/75 leading-relaxed">
                  {profile.intellectualJourney}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/archive"
                  className="px-5 py-2.5 rounded-full bg-[#F8EBDD] text-[#181512] text-xs sm:text-sm font-bold hover:bg-[#B51F28] hover:text-[#F8EBDD] transition-colors inline-flex items-center gap-2"
                >
                  <span>استكشف المقالات</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/research"
                  className="px-5 py-2.5 rounded-full border border-[#F8EBDD]/35 text-[#F8EBDD] text-xs sm:text-sm font-bold hover:border-[#F8EBDD] transition-colors"
                >
                  البحوث والدراسات
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 7. Newsletter */}
        <NewsletterCard />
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
