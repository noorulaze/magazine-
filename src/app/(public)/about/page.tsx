import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Compass, Mail, Target } from "lucide-react";
import { BotanicalCorner } from "@/components/EditorialDecor";
import { EditorialImage } from "@/components/EditorialImage";
import { resolvePublicContactEmail } from "@/lib/constants";
import { getCachedScholarProfile } from "@/lib/public-cache";

export const metadata: Metadata = {
  title: "عن المجلة",
  description:
    "التعريف بمشروع مجلة مليبار الرقمية، رسالته ورؤيته وأهدافه في حفظ المعرفة والأدب والبحوث.",
  alternates: {
    canonical: "/about",
  },
};

export default async function AboutPage() {
  const profile = await getCachedScholarProfile();
  const contactEmail = resolvePublicContactEmail(profile.contactEmail);

  return (
      <div className="space-y-8 animate-editorial">
        {/* Split Arch & Manuscripts Header */}
        <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-gradient-to-bl from-[#FAF6EF] via-[#EFE2D1]/60 to-[#FAF6EF] editorial-lattice">
          <BotanicalCorner className="hidden sm:block w-24 h-24 absolute -top-2 -right-2 opacity-70" />
          <div className="grid grid-cols-1 md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-10 space-y-3.5">
              <span className="text-xs font-bold text-[#244C3B]">
                التعريف بالمنصة
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#76232C] font-reading">
                عن مجلة مليبار الرقمية
              </h1>
              <p className="text-base sm:text-lg font-bold text-[#282421] leading-relaxed font-reading">
                منصة رقمية للمعرفة والأدب والبحوث والإسهامات الفكرية باللغة العربية.
              </p>
              <p className="text-sm sm:text-base text-[#282421]/80 leading-[1.9] font-reading">
                مجلة مليبار الرقمية منصة رقمية تُعنى بنشر المقالات الفكرية، والبحوث والدراسات، والمراجعات، والقصائد، والقصص، والآراء، والمؤلفات، وحفظها في أرشيف عربي منظم ييسّر وصول القراء والباحثين إليها.
              </p>
            </div>
            <div className="md:col-span-5 relative h-56 md:h-full min-h-[240px] md:min-h-[260px] bg-[#EFE2D1]">
              <EditorialImage
                src="/images/editorial/about-sanctuary.jpg"
                alt="رواق علمي بأقواس حجرية ومشربية يضم رحلاً خشبياً ومخطوطاً مفتوحاً"
                mode="fill"
                objectPosition="object-center"
                priority
                className="w-full h-full"
              />
              <span
                aria-hidden="true"
                className="hidden md:block absolute inset-0 bg-gradient-to-l from-[#FAF6EF] via-[#FAF6EF]/35 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </section>

        {/* Three Institutional Pillars (Forest Green, Deep Burgundy, Muted Gold) */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] p-6 space-y-3 border-t-4 border-t-[#244C3B]">
            <div className="w-10 h-10 rounded-full bg-[#244C3B]/10 text-[#244C3B] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-[#244C3B]">رسالتنا</h2>
            <p className="text-sm text-[#282421]/85 leading-[1.85] font-reading">
              توثيق الأعمال المكتوبة القيّمة وعرضها في بيئة قراءة عربية هادئة تحترم أصالة النص ودقة التوثيق ووضوح الإخراج الطباعي.
            </p>
          </div>

          <div className="rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] p-6 space-y-3 border-t-4 border-t-[#76232C]">
            <div className="w-10 h-10 rounded-full bg-[#76232C]/10 text-[#76232C] flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-[#76232C]">رؤيتنا</h2>
            <p className="text-sm text-[#282421]/85 leading-[1.85] font-reading">
              الإسهام في إتاحة الكتابات العلمية والأدبية والفكرية للقراء والباحثين عبر منصة رقمية منظمة تدعم البحث المتأني والتلقي الموثّق.
            </p>
          </div>

          <div className="rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] p-6 space-y-3 border-t-4 border-t-[#B89554]">
            <div className="w-10 h-10 rounded-full bg-[#B89554]/15 text-[#8A6A30] flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-[#8A6A30]">هدفنا</h2>
            <p className="text-sm text-[#282421]/85 leading-[1.85] font-reading">
              جمع المحتوى الأدبي والفكري في تصنيفات واضحة تشمل المراجعات والمقالات والقصائد والقصص والآراء، إلى جانب قسم المكتبة عند نشر المؤلفات، بما يسهل استكشاف النصوص والرجوع إليها.
            </p>
          </div>
        </section>

        {/* Archive Objectives Band */}
        <section className="relative overflow-hidden rounded-2xl border border-[#244C3B]/25 bg-gradient-to-l from-[#244C3B] to-[#1A382B] text-[#FAF6EF] p-6 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div aria-hidden="true" className="absolute inset-0 burgundy-lattice opacity-60 pointer-events-none" />
          <div className="relative space-y-2.5">
            <h2 className="text-lg sm:text-xl font-bold text-[#DFC79A]">
              أهداف الأرشيف الرقمي
            </h2>
            <ul className="space-y-1.5 text-sm sm:text-base text-[#FAF6EF]/90 leading-relaxed font-reading list-disc pr-5">
              <li>صون النصوص الأدبية والفكرية والبحوث العلمية في بيئة منظمة.</li>
              <li>تقديم المحتوى العربي بإخراج طباعي يحترم جمالية الخط العربي.</li>
              <li>تيسير البحث والتصنيف عبر المراجعات والمقالات والقصائد والقصص والآراء والمؤلفات.</li>
            </ul>
            <p className="text-sm sm:text-base text-[#FAF6EF]/90 pt-1">
              للتواصل والاستفسارات التحريرية:{" "}
              <a
                href={`mailto:${contactEmail}`}
                dir="ltr"
                className="inline-flex items-center gap-1.5 font-bold text-[#DFC79A] hover:text-[#FAF6EF] underline underline-offset-4"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </p>
          </div>

          <div className="relative flex flex-wrap gap-3 shrink-0">
            <Link
              href="/archive"
              className="min-h-[44px] px-6 rounded-full bg-[#B89554] text-[#282421] text-xs sm:text-sm font-extrabold hover:bg-[#DFC79A] transition-colors inline-flex items-center gap-2"
            >
              <span>تصفح الأرشيف</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link
              href="/books"
              className="min-h-[44px] px-5 rounded-full border border-[#FAF6EF]/35 bg-white/10 text-xs sm:text-sm font-bold text-[#FAF6EF] hover:bg-white/20 transition-colors inline-flex items-center"
            >
              المكتبة
            </Link>
            <Link
              href="/contact"
              className="min-h-[44px] px-5 rounded-full border border-[#FAF6EF]/35 bg-white/10 text-xs sm:text-sm font-bold text-[#FAF6EF] hover:bg-white/20 transition-colors inline-flex items-center"
            >
              تواصل معنا
            </Link>
          </div>
        </section>
      </div>
  );
}
