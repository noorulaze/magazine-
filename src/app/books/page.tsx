import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { BooksExplorer } from "@/components/BooksExplorer";
import { MOCK_BOOKS, MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "المكتبة",
  description: "مكتبة المؤلفات والإصدارات في أرشيف الإرشاد.",
};

export default function BooksPage() {
  return (
    <PublicShell profile={MOCK_PROFILE}>
      <div className="space-y-6 animate-editorial">
        <header className="space-y-2 pb-2">
          <span className="text-xs font-bold text-[#76232C]">
            المؤلفات والإصدارات
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#282421] font-reading">
            المكتبة
          </h1>
          <p className="text-sm sm:text-base text-[#77716A] max-w-2xl leading-relaxed">
            فهرس المؤلفات والدراسات مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل كتاب.
          </p>
        </header>

        <BooksExplorer books={MOCK_BOOKS} />
      </div>
    </PublicShell>
  );
}
