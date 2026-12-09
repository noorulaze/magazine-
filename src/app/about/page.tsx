import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { NewsletterCard } from "@/components/NewsletterCard";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getScholarProfile } from "@/lib/queries";

export const metadata: Metadata = {
  title: "من نحن — السيرة العلمية للأستاذ",
  description:
    "السيرة العلمية للأستاذ، التكوين المعرفي، الإسهامات الأدبية، ورسالة أرشيف الإرشاد.",
};

async function AboutContent() {
  await connection();
  const profile = await getScholarProfile();

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 animate-editorial">
        {/* TURUQ About Hero Header */}
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 text-center space-y-4">
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] tracking-tight">
            عن <span className="text-[#B51F28]">الإرشاد</span> والأستاذ
          </h1>
          <p className="text-base sm:text-lg text-[#6A5F55] max-w-2xl mx-auto font-reading leading-relaxed">
            «{profile.tagline}»
          </p>
        </section>

        {/* Two-Column TURUQ About Spread */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="overflow-hidden rounded-xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[3/4]">
                <img
                  src={profile.portraitUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-[#B51F28] font-reading">
                  {profile.name}
                </h2>
                <p className="text-sm text-[#6A5F55] mt-1">{profile.title}</p>
              </div>

              <blockquote className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-4 text-sm sm:text-base leading-relaxed font-reading">
                «{profile.shortBio}»
              </blockquote>
            </div>

            {profile.contactEmail && (
              <div className="pt-4 border-t border-[#D9C9B5] text-xs text-[#6A5F55]">
                التواصل التحريري:{" "}
                <span className="font-bold text-[#24211E]">
                  {profile.contactEmail}
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-[#24211E]">
                التكوين العلمي والمسيرة الأكاديمية
              </h2>
              <p className="text-base sm:text-lg text-[#24211E]/90 leading-[2] font-reading">
                {profile.education}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-[#24211E]">
                الإسهامات الأدبية والفكرية
              </h2>
              <p className="text-base sm:text-lg text-[#24211E]/90 leading-[2] font-reading">
                {profile.literaryContributions}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 space-y-4">
              <h2 className="text-xl font-bold text-[#24211E]">
                الرحلة الفكرية ومنهجية الكتابة
              </h2>
              <p className="text-base sm:text-lg text-[#24211E]/90 leading-[2] font-reading">
                {profile.intellectualJourney}
              </p>
            </div>
          </div>
        </section>

        {/* Chronological Milestones */}
        {profile.milestones.length > 0 && (
          <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 space-y-6">
            <h2 className="text-xl sm:text-2xl font-bold text-[#24211E]">
              محطات في المسيرة العلمية
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {profile.milestones.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] p-5 space-y-2"
                >
                  <span className="inline-block px-2.5 py-0.5 rounded bg-[#B51F28] text-[#F8EBDD] text-xs font-bold">
                    {m.year}
                  </span>
                  <h3 className="text-base font-bold text-[#24211E] leading-snug">
                    {m.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#6A5F55] leading-relaxed">
                    {m.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TURUQ Dark Spotlight Card */}
        <section className="rounded-2xl bg-[#181512] text-[#F8EBDD] p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold font-reading">
                الإرشاد — أرشيف المعرفة والأدب والبحث
              </h2>
              <p className="text-sm text-[#F8EBDD]/75 leading-relaxed">
                بوابة رقمية توثق الأعمال الفكرية واللغوية والشعرية للأستاذ، وتتيحها للقراء والباحثين بتصميم عربي أصيل.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/archive"
                className="px-5 py-2.5 rounded-full bg-[#F8EBDD] text-[#181512] text-xs sm:text-sm font-bold hover:bg-[#B51F28] hover:text-[#F8EBDD] transition-colors inline-flex items-center gap-2"
              >
                <span>تصفح الأرشيف</span>
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Link
                href="/books"
                className="px-5 py-2.5 rounded-full border border-[#F8EBDD]/35 text-[#F8EBDD] text-xs sm:text-sm font-bold hover:border-[#F8EBDD] transition-colors"
              >
                تصفح الكتب
              </Link>
            </div>
          </div>
        </section>

        <NewsletterCard />
      </div>
    </PublicShell>
  );
}

export default function AboutPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AboutContent />
    </Suspense>
  );
}
