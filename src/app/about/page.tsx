import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "عن الإرشاد",
  description:
    "التعريف بمشروع الإرشاد الرقمي، رسالته ورؤيته وأهدافه في حفظ المعرفة والأدب والبحوث.",
};

export default function AboutPage() {
  const profile = MOCK_PROFILE;

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 animate-editorial">
        <header className="space-y-2 pb-6 border-b border-[#E3D8C9]">
          <span className="text-xs font-bold text-[#76232C]">التعريف بالمنصة</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282421]">
            عن <span className="text-[#76232C]">الإرشاد</span>
          </h1>
          <p className="text-base text-[#77716A] max-w-2xl font-reading leading-relaxed">
            {profile.tagline}
          </p>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="overflow-hidden rounded-lg border border-[#E3D8C9] bg-[#F1E7D9] aspect-[4/3]">
              <img
                src="/images/cover-heritage.jpg"
                alt="أرشيف الإرشاد"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-sm sm:text-base text-[#282421] leading-[1.9] font-reading border-r-2 border-[#76232C] pr-4">
              {profile.shortBio}
            </p>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2 pb-5 border-b border-[#E3D8C9]">
              <h2 className="text-lg font-bold text-[#76232C]">
                الرسالة والرؤية
              </h2>
              <p className="text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
                {profile.education}
              </p>
              <p className="text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
                {profile.intellectualJourney}
              </p>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-bold text-[#76232C]">
                أهداف الأرشيف
              </h2>
              <ul className="space-y-2 text-sm sm:text-base text-[#282421]/90 leading-relaxed font-reading list-disc pr-5">
                <li>صون النصوص الأدبية والفكرية والبحوث العلمية في بيئة رقمية منظمة.</li>
                <li>تقديم المحتوى العربي بإخراج طباعي يحترم جمالية الخط العربي ووضوح القراءة.</li>
                <li>تيسير البحث والتصنيف الموضوعي عبر المقالات والدراسات والشعر والمراجعات والمؤلفات.</li>
              </ul>

              <div className="pt-4 flex flex-wrap gap-3">
                <Link
                  href="/archive"
                  className="min-h-[42px] px-5 rounded-lg bg-[#76232C] text-[#FAF6EF] text-xs sm:text-sm font-bold hover:bg-[#5C1A21] transition-colors inline-flex items-center gap-2"
                >
                  <span>تصفح الأرشيف</span>
                  <ArrowLeft className="w-4 h-4" />
                </Link>
                <Link
                  href="/books"
                  className="min-h-[42px] px-5 rounded-lg border border-[#E3D8C9] bg-[#F1E7D9]/55 text-xs sm:text-sm font-bold text-[#282421] hover:border-[#76232C]"
                >
                  المكتبة
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
