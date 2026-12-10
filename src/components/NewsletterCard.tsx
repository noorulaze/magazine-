"use client";

import React from "react";
import { Mail } from "lucide-react";
import { SubscribeForm } from "./SubscribeForm";

export function NewsletterCard() {
  return (
    <section className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-9">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#76232C]">
            <Mail className="w-4 h-4" />
            <span>النشرة البريدية للأرشيف</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#282421] leading-tight font-reading">
            اشترك في نشرتنا البريدية
          </h2>
          <p className="text-sm text-[#77716A] leading-relaxed">
            ابقَ على اطلاع بأحدث المقالات والكتب والبحوث والإصدارات الجديدة من الإرشاد.
          </p>
        </div>

        <div className="lg:col-span-6">
          <SubscribeForm />
        </div>
      </div>
    </section>
  );
}
