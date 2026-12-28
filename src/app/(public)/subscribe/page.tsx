import React from "react";
import type { Metadata } from "next";
import { CATEGORIES } from "@/lib/constants";
import { SubscribeForm } from "@/components/SubscribeForm";

export const metadata: Metadata = {
  title: "اشترك في النشرة البريدية",
  description:
    "تابع جديد مجلة مليبار الرقمية من المراجعات والمقالات والقصائد والقصص والآراء والإصدارات الجديدة.",
  alternates: {
    canonical: "/subscribe",
  },
};

export default function SubscribePage() {
  return (
    <div className="max-w-6xl mx-auto py-3 sm:py-6 lg:py-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Desktop/Tablet LEFT SIDE (md:order-2 in RTL) | Mobile TOP (order-1): Subscription Information */}
        <section
          aria-labelledby="subscribe-heading"
          className="order-1 md:order-2 md:col-span-6 lg:col-span-7 rounded-2xl border border-[#D5BE94]/80 bg-[#EFE2D1]/50 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4 sm:space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#76232C]">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#B89554]"
              />
              <span>النشرة البريدية</span>
            </div>

            <div className="space-y-2.5">
              <h1
                id="subscribe-heading"
                className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#76232C] leading-[1.32] font-reading"
              >
                اشترك في مجلة مليبار الرقمية
              </h1>
              <div
                aria-hidden="true"
                className="h-[2px] w-14 bg-[#B89554]/80 rounded-full"
              />
            </div>

            <p className="text-sm sm:text-base text-[#282421]/90 leading-[1.9] font-reading">
              تابع جديد مجلة مليبار الرقمية، وكن أول من يطّلع على أحدث المقالات والقصائد
              والمراجعات والقصص والآراء والإصدارات الجديدة فور نشرها في الأرشيف.
            </p>

            <div className="pt-1 space-y-2">
              <p className="text-xs font-bold text-[#76523B]">
                أقسام النشر التي تصلك تحديثاتها:
              </p>
              <ul className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <li
                    key={cat.slug}
                    className="px-3.5 py-1.5 rounded-full border border-[#D5BE94] bg-[#FFFDF9]/85 text-xs sm:text-sm font-bold text-[#282421]"
                  >
                    {cat.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-[#D5BE94]/70 space-y-2 text-xs sm:text-sm text-[#5E5750] leading-relaxed font-reading">
            <p>
              يُحفظ بريدك الإلكتروني بأمان لإشعارك عند نشر محتوى جديد دون رسائل غير ضرورية،
              ويمكنك إلغاء الاشتراك في أي وقت.
            </p>
            <p className="text-[11px] sm:text-xs text-[#76523B]">
              ملاحظة: خدمة إرسال الإشعارات البريدية التلقائية متوقفة مؤقتاً حالياً لحين اكتمال تهيئة خادم البريد، بينما تُحفظ طلبات الاشتراك الجديدة بأمان في قاعدة البيانات.
            </p>
          </div>
        </section>

        {/* Desktop/Tablet RIGHT SIDE (md:order-1 in RTL) | Mobile BOTTOM (order-2): Subscription Form */}
        <section
          aria-labelledby="subscribe-form-heading"
          className="order-2 md:order-1 md:col-span-6 lg:col-span-5 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-8 shadow-[0_10px_28px_rgba(40,36,33,0.05)] flex flex-col justify-center"
        >
          <div className="space-y-1.5 pb-5 mb-5 border-b border-[#E3D8C9]">
            <h2
              id="subscribe-form-heading"
              className="text-lg sm:text-xl font-extrabold text-[#282421] font-reading"
            >
              التسجيل بالبريد الإلكتروني
            </h2>
            <p className="text-xs text-[#77716A]">
              أدخل بريدك الإلكتروني لتلقي إشعارات الإصدارات الجديدة.
            </p>
          </div>

          <SubscribeForm />
        </section>
      </div>
    </div>
  );
}
