import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#F8EBDD] text-[#24211E] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-8 text-center space-y-5">
        <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
          ٤٠٤
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-reading text-[#24211E]">
          الصفحة غير موجودة
        </h1>
        <p className="text-sm text-[#6A5F55] leading-relaxed">
          ربما تم نقل المادة المطلوبة أو تعديل رابطها في الأرشيف. يمكنك العودة إلى الصفحة الرئيسية أو البحث في الأرشيف.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F]"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>الرئيسية</span>
          </Link>
          <Link
            href="/archive"
            className="px-5 py-2.5 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold hover:border-[#B51F28]"
          >
            الأرشيف
          </Link>
        </div>
      </div>
    </div>
  );
}
