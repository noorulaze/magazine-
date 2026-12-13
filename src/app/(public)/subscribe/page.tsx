import React from "react";
import type { Metadata } from "next";
import { SubscribeForm } from "@/components/SubscribeForm";

export const metadata: Metadata = {
  title: "اشترك في الإرشاد",
  description: "ابقَ على اطلاع بأحدث منشوراتنا.",
};

export default function SubscribePage() {
  return (
    <div className="min-h-[55vh] flex items-center justify-center py-10 sm:py-16 px-2 animate-editorial">
      <section
        aria-labelledby="subscribe-heading"
        className="w-full max-w-md rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-9 shadow-[0_14px_36px_rgba(40,36,33,0.06)] space-y-6 text-center"
      >
        <div className="space-y-2.5">
          <div
            aria-hidden="true"
            className="mx-auto w-10 h-0.5 rounded-full bg-[#B89554]"
          />
          <h1
            id="subscribe-heading"
            className="text-2xl sm:text-3xl font-extrabold text-[#76232C] leading-[1.35] font-reading"
          >
            اشترك في الإرشاد
          </h1>
          <p className="text-sm sm:text-base text-[#5E5750] leading-relaxed font-reading">
            ابقَ على اطلاع بأحدث منشوراتنا
          </p>
        </div>

        <SubscribeForm />
      </section>
    </div>
  );
}
