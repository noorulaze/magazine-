import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { OFFICIAL_CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "شروط الاستخدام",
  description: "شروط استخدام المحتوى والمواد المنشورة في مجلة مليبار الرقمية.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsPage() {
  return (
      <article className="py-4 space-y-5 max-w-3xl mx-auto animate-editorial">
        <header className="pb-4 border-b border-[#E3D8C9]">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#76232C] font-reading">
            شروط الاستخدام
          </h1>
        </header>
        <div className="space-y-4 text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
          <p>
            جميع النصوص والمقالات والبحوث والمواد المعروضة في مجلة مليبار الرقمية متاحة للقراءة والاطلاع والاستفادة المعرفية والبحثية.
          </p>
          <p>
            يُرجى عند الاقتباس من أي مادة أو بحث ذكر المصدر وتوثيق العنوان بدقة حفاظاً على الأمانة العلمية وحقوق التأليف والنشر.
          </p>
          <p>
            لطلبات الإذن أو الملاحظات التحريرية وحقوق النشر، يرجى مراسلتنا عبر البريد الرسمي{" "}
            <a
              href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
              dir="ltr"
              className="font-bold text-[#76232C] underline underline-offset-4"
            >
              {OFFICIAL_CONTACT_EMAIL}
            </a>{" "}
            أو عبر{" "}
            <Link href="/contact" className="font-bold text-[#76232C] underline underline-offset-4">
              نموذج التواصل
            </Link>
            .
          </p>
        </div>
      </article>
  );
}
