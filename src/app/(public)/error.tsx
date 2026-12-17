"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function PublicErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      dir="rtl"
      className="max-w-2xl mx-auto my-14 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-8 text-center space-y-5 shadow-[0_14px_40px_rgba(40,36,33,0.06)]"
    >
      <div className="mx-auto w-12 h-12 rounded-full bg-[#76232C]/10 flex items-center justify-center text-[#76232C]">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#282421] font-reading">
          تعذّر تحميل المحتوى مؤقتاً
        </h1>
        <p className="text-sm sm:text-base text-[#5E5750] leading-relaxed">
          نعتذر عن هذا الخلل المؤقت في الاتصال بقاعدة بيانات الأرشيف. يرجى تحديث الصفحة أو المحاولة بعد قليل.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>إعادة المحاولة</span>
        </button>
        <Link
          href="/"
          className="inline-flex items-center px-5 py-2.5 rounded-full border border-[#D5BE94] text-[#282421] text-sm font-bold hover:bg-[#EFE2D1]/60 transition-colors"
        >
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
