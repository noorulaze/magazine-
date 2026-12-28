import React from "react";
import { PublicShell } from "@/components/PublicShell";
import { getCachedScholarProfile } from "@/lib/public-cache";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCachedScholarProfile();
  return (
    <PublicShell
      footerInfo={{
        tagline: profile.tagline,
        contactEmail: profile.contactEmail,
      }}
    >
      {children}
    </PublicShell>
  );
}
