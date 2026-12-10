import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAF6EF] text-[#282421] flex items-center justify-center px-4">
      <div className="max-w-md w-full border-y border-[#E3D8C9] py-8 text-center space-y-4">
        <span className="inline-block text-xs font-bold text-[#76232C]">
          ٤٠٤
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-reading text-[#282421]">
          الصفحة غير موجودة
        </h1>
        <p className="text-sm text-[#77716A] leading-relaxed">
          ربما تم نقل المادة المطلوبة أو تعديل رابطها في الأرشيف. يمكنك العودة إلى الصفحة الرئيسية أو البحث في الأرشيف.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1A21]"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>الرئيسية</span>
          </Link>
          <Link
            href="/archive"
            className="px-5 py-2.5 rounded-lg border border-[#E3D8C9] bg-[#F1E7D9]/55 text-xs font-bold hover:border-[#76232C]"
          >
            الأرشيف
          </Link>
        </div>
      </div>
    </div>
  );
}
