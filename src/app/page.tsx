import React from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Clock } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { ArticleCard } from "@/components/ArticleCard";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import { MOCK_BOOKS, MOCK_PROFILE, MOCK_PUBLICATIONS } from "@/lib/mock-data";

export default function HomePage() {
  const profile = MOCK_PROFILE;
  const featuredPub = MOCK_PUBLICATIONS[0];
  const latestItems = MOCK_PUBLICATIONS.slice(1, 5);
  const selectedBooks = MOCK_BOOKS.slice(0, 3);

  return (
    <PublicShell profile={profile}>
      <div className="space-y-10 sm:space-y-12 animate-editorial">
        {/* 2. Distinctive Arabic Brand Hero (Open Editorial Masthead) */}
        <section className="pb-8 border-b border-[#E3D8C9]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-block text-xs font-bold text-[#76232C] tracking-wide">
                الأرشيف الأدبي والفكري
              </span>
              <h1 className="text-4xl sm:text-5xl font-extrabold text-[#282421] leading-[1.2] font-reading">
                <span className="text-[#76232C]">الإرشاد</span> — ذاكرة الكلمة والبحث
              </h1>
              <p className="text-base sm:text-lg text-[#77716A] leading-[1.85] max-w-xl font-reading">
                {profile.tagline}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <Link
                  href="/archive"
                  className="min-h-[44px] px-5 rounded-lg bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1A21] transition-colors inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
                >
                  <span>تصفح الأرشيف</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/books"
                  className="min-h-[44px] px-5 rounded-lg border border-[#E3D8C9] bg-[#F1E7D9]/55 text-sm font-bold text-[#282421] hover:border-[#76232C] hover:text-[#76232C] transition-colors inline-flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-[#76232C]" />
                  <span>المكتبة</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-lg border border-[#E3D8C9] aspect-[16/10] bg-[#F1E7D9]">
                <img
                  src="/images/essay-qalam.jpg"
                  alt="القلم والمحبرة والمخطوط"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. One Featured Publication (Asymmetric Tinted Spread) */}
        {featuredPub && (
          <section
            aria-label="المادة المختارة"
            className="bg-[#F1E7D9]/55 border-y border-[#E3D8C9] px-5 py-7 sm:px-8 sm:py-9 rounded-lg"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
              <div className="lg:col-span-6 space-y-3.5 order-2 lg:order-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="px-2.5 py-0.5 rounded bg-[#76232C] text-[#FAF6EF] font-bold">
                    اختيار التحرير
                  </span>
                  <span className="font-bold text-[#76232C]">
                    {getCategoryLabel(featuredPub.category)}
                  </span>
                  <span className="text-[#77716A]">•</span>
                  <span className="text-[#77716A] inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {toArabicDigits(featuredPub.readingMinutes)} د قراءة
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282421] leading-[1.35] font-reading">
                  <Link
                    href={`/articles/${featuredPub.slug}`}
                    className="hover:text-[#76232C] transition-colors"
                  >
                    {featuredPub.title}
                  </Link>
                </h2>

                <p className="text-sm sm:text-base text-[#282421]/85 leading-[1.85] font-reading">
                  {featuredPub.excerpt}
                </p>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3D8C9]">
                  <span className="text-xs text-[#77716A]">
                    {featuredPub.authorName} — {formatArabicDate(featuredPub.publishedAt)}
                  </span>
                  <Link
                    href={`/articles/${featuredPub.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#76232C] hover:underline"
                  >
                    <span>اقرأ المادة كاملة</span>
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 order-1 lg:order-2">
                <Link
                  href={`/articles/${featuredPub.slug}`}
                  className="group block overflow-hidden rounded-lg border border-[#E3D8C9] aspect-[16/10] bg-[#FAF6EF]"
                >
                  <img
                    src={featuredPub.coverImage}
                    alt={featuredPub.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* 4. Latest Writings */}
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#E3D8C9]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#282421]">
              أحدث الكتابات
            </h2>
            <Link
              href="/archive"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#76232C] hover:underline"
            >
              <span>الأرشيف الكامل</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {latestItems.map((item) => (
              <ArticleCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* 5. Selected Books */}
        <section className="bg-[#F1E7D9]/45 border border-[#E3D8C9] rounded-lg px-5 py-7 sm:px-8 sm:py-9">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
            <div className="lg:col-span-5 space-y-3">
              <span className="text-xs font-bold text-[#76232C]">
                مكتبة الإرشاد
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282421] leading-snug">
                مؤلفات مختارة
              </h2>
              <p className="text-sm text-[#77716A] leading-relaxed">
                أعمال مطبوعة ودراسات منهجية مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بها.
              </p>
              <div className="pt-2">
                <Link
                  href="/books"
                  className="min-h-[42px] inline-flex items-center gap-2 px-5 rounded-lg bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1A21] transition-colors"
                >
                  <span>دخول المكتبة</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-3 gap-3 sm:gap-5">
                {selectedBooks.map((book) => (
                  <Link
                    key={book.id}
                    href={`/books/${book.slug}`}
                    className="group block space-y-2"
                  >
                    <div className="overflow-hidden rounded-lg border border-[#E3D8C9] bg-[#FAF6EF] aspect-[3/4] shadow-[0_10px_24px_rgba(40,36,33,0.1)]">
                      <img
                        src={book.coverImage}
                        alt={book.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#282421] line-clamp-2 font-reading group-hover:text-[#76232C] transition-colors">
                      {book.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
