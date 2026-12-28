import React from "react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter, type FooterBrandInfo } from "./SiteFooter";

export function PublicShell({
  footerInfo,
  children,
}: {
  footerInfo: FooterBrandInfo;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EF] text-[#282421]">
      <SiteHeader />
      <main className="flex-1 w-full max-w-[1380px] 2xl:max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-6 sm:py-8 lg:py-10">
        {children}
      </main>
      <SiteFooter info={footerInfo} />
    </div>
  );
}
