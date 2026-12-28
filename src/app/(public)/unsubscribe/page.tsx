import React, { Suspense } from "react";
import type { Metadata } from "next";
import { UnsubscribeClient } from "@/components/UnsubscribeClient";

export const metadata: Metadata = {
  title: "إلغاء الاشتراك",
  description: "إلغاء الاشتراك من النشرة البريدية لموقع مجلة مليبار الرقمية.",
  alternates: { canonical: "/unsubscribe" },
  robots: { index: false, follow: false },
};

export default function UnsubscribePage() {
  return (
    <div className="max-w-xl mx-auto py-6 sm:py-10 animate-editorial">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-8 text-center text-sm text-[#77716A]">
            جاري تحميل صفحة إدارة الاشتراك...
          </div>
        }
      >
        <UnsubscribeClient />
      </Suspense>
    </div>
  );
}
