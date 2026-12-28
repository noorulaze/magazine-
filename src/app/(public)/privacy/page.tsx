import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { OFFICIAL_CONTACT_EMAIL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "سياسة الخصوصية الخاصة بموقع مجلة مليبار الرقمية.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
      <article className="py-4 space-y-5 max-w-3xl mx-auto animate-editorial">
        <header className="pb-4 border-b border-[#E3D8C9]">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#76232C] font-reading">
            سياسة الخصوصية
          </h1>
        </header>
        <div className="space-y-4 text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
          <p>
            تحترم مجلة مليبار الرقمية خصوصية زوارها وقرائها، ولا تجمع بيانات شخصية دون موافقة صريحة من المستخدم.
          </p>
          <p>
            يُستخدم تصفح الأرشيف والمكتبة لأغراض القراءة والبحث العلمي والثقافي دون تتبع إعلاني أو مشاركة لبيانات الزوار مع أطراف خارجية.
          </p>
          <p>
            لأي استفسار يتعلق بالخصوصية أو بيانات الاشتراك، يمكنكم التواصل معنا عبر البريد الرسمي{" "}
            <a
              href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
              dir="ltr"
              className="font-bold text-[#76232C] underline underline-offset-4"
            >
              {OFFICIAL_CONTACT_EMAIL}
            </a>{" "}
            أو من خلال{" "}
            <Link href="/contact" className="font-bold text-[#76232C] underline underline-offset-4">
              صفحة التواصل
            </Link>
            .
          </p>
        </div>
      </article>
  );
}
