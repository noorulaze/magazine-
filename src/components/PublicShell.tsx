import React from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import type { ScholarProfile } from "@/lib/types";

export function PublicShell({
  profile,
  children,
}: {
  profile: ScholarProfile;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8EBDD] text-[#24211E]">
      <SiteHeader />
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-3 sm:px-6 pt-6 pb-8">
        {children}
      </main>
      <SiteFooter profile={profile} />
    </div>
  );
}
