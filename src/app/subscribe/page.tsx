import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { BookOpen, Feather, ScrollText } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { BotanicalCorner } from "@/components/EditorialDecor";
import { SubscribeForm } from "@/components/SubscribeForm";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getScholarProfile } from "@/lib/queries";

export const metadata: Metadata = {
  title: "اشترك في نشرتنا البريدية",
  description:
    "ابقَ على اطلاع بأحدث المقالات والكتب والبحوث والإصدارات الجديدة من الإرشاد.",
};

async function SubscribeContent() {
  await connection();
  const profile = await getScholarProfile();

  return (
    <PublicShell profile={profile}>
      <div className="max-w-4xl mx-auto py-3 sm:py-6 animate-editorial">
        <section className="relative overflow-hidden rounded-2xl border border-[#D5BE94] bg-gradient-to-bl from-[#FAF6EF] via-[#EFE2D1]/55 to-[#FAF6EF] shadow-[0_14px_38px_rgba(40,36,33,0.07)] editorial-lattice">
          <BotanicalCorner className="hidden sm:block w-24 h-24 absolute -top-2 -right-2 opacity-80 animate-float-gentle" />
          <BotanicalCorner className="hidden sm:block w-20 h-20 absolute -bottom-2 -left-2 rotate-180 opacity-65" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 p-6 sm:p-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-[#D5BE94] bg-[#FFFDF9]/95 text-xs font-bold text-[#244C3B]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#76232C]" />
                <span>النشرة البريدية للأرشيف</span>
              </span>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#76232C] leading-[1.35] font-reading">
                اشترك في نشرتنا البريدية
              </h1>

              <p className="text-sm sm:text-base text-[#282421]/85 leading-[1.9] font-reading">
                ابقَ على اطلاع بأحدث المقالات والكتب والبحوث والإصدارات الجديدة من الإرشاد.
              </p>

              <ul className="space-y-2.5 pt-2 text-xs sm:text-sm text-[#5E5750]">
                <li className="flex items-center gap-2.5">
                  <ScrollText className="w-4 h-4 text-[#76232C] shrink-0" />
                  <span>إشعار فوري عند نشر المقالات والبحوث المحكمة</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#244C3B] shrink-0" />
                  <span>تنبيهات بأحدث المؤلفات المضافة إلى المكتبة</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Feather className="w-4 h-4 text-[#B89554] shrink-0" />
                  <span>مختارات الشعر والأدب دون رسائل مزعجة</span>
                </li>
              </ul>

              <div className="pt-2 flex flex-wrap gap-3 text-xs font-bold">
                <Link
                  href="/archive"
                  className="text-[#76232C] hover:underline"
                >
                  تصفح الأرشيف ←
                </Link>
                <Link
                  href="/books"
                  className="text-[#244C3B] hover:underline"
                >
                  زيارة المكتبة ←
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-7 shadow-[0_10px_28px_rgba(40,36,33,0.06)]">
                <SubscribeForm />
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

export default function SubscribePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SubscribeContent />
    </Suspense>
  );
}
