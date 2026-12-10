import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "شروط الاستخدام",
  description: "شروط استخدام المحتوى والمواد المنشورة في أرشيف الإرشاد.",
};

export default function TermsPage() {
  return (
    <PublicShell profile={MOCK_PROFILE}>
      <article className="py-4 space-y-5 max-w-3xl mx-auto animate-editorial">
        <header className="pb-4 border-b border-[#E3D8C9]">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#76232C] font-reading">
            شروط الاستخدام
          </h1>
        </header>
        <div className="space-y-4 text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
          <p>
            جميع النصوص والمقالات والبحوث والمواد المعروضة في أرشيف الإرشاد متاحة للقراءة والاطلاع والاستفادة المعرفية والبحثية.
          </p>
          <p>
            يُرجى عند الاقتباس من أي مادة أو بحث ذكر المصدر وتوثيق العنوان بدقة حفاظاً على الأمانة العلمية وحقوق التأليف والنشر.
          </p>
        </div>
      </article>
    </PublicShell>
  );
}
