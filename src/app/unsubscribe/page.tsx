import React, { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { PublicShell } from "@/components/PublicShell";
import { UnsubscribeClient } from "@/components/UnsubscribeClient";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getScholarProfile } from "@/lib/queries";

export const metadata: Metadata = {
  title: "إلغاء الاشتراك",
  description: "إلغاء الاشتراك من النشرة البريدية لموقع الإرشاد.",
};

async function UnsubscribeContent() {
  await connection();
  const profile = await getScholarProfile();

  return (
    <PublicShell profile={profile}>
      <div className="max-w-xl mx-auto py-6 sm:py-10 animate-editorial">
        <UnsubscribeClient />
      </div>
    </PublicShell>
  );
}

export default function UnsubscribePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UnsubscribeContent />
    </Suspense>
  );
}
