import React from "react";
import type { Metadata } from "next";
import { PublicShell } from "@/components/PublicShell";
import { MOCK_PROFILE } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "سياسة الخصوصية",
  description: "سياسة الخصوصية الخاصة بأرشيف الإرشاد الرقمي.",
};

export default function PrivacyPage() {
  return (
    <PublicShell profile={MOCK_PROFILE}>
      <article className="py-4 space-y-5 max-w-3xl mx-auto animate-editorial">
        <header className="pb-4 border-b border-[#E3D8C9]">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#76232C] font-reading">
            سياسة الخصوصية
          </h1>
        </header>
        <div className="space-y-4 text-sm sm:text-base text-[#282421]/90 leading-[1.95] font-reading">
          <p>
            تحترم منصة الإرشاد خصوصية زوارها وقرائها، ولا تجمع بيانات شخصية دون موافقة صريحة من المستخدم.
          </p>
          <p>
            يُستخدم تصفح الأرشيف والمكتبة لأغراض القراءة والبحث العلمي والثقافي دون تتبع إعلاني أو مشاركة لبيانات الزوار مع أطراف خارجية.
          </p>
        </div>
      </article>
    </PublicShell>
  );
}
