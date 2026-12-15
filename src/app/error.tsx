"use client";

import React from "react";

export default function AppErrorBoundary({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      dir="rtl"
      className="min-h-[60vh] flex items-center justify-center px-4 py-12 bg-[#FAF6EF] text-[#282421]"
    >
      <div className="max-w-lg w-full rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-8 text-center space-y-4">
        <h1 className="text-xl font-extrabold font-reading">
          خدمة الأرشيف غير متاحة مؤقتاً
        </h1>
        <p className="text-sm text-[#5E5750] leading-relaxed">
          تعذر الاتصال بخدمة البيانات حالياً. يرجى المحاولة مرة أخرى بعد لحظات.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="px-6 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] transition-colors cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    </div>
  );
}
