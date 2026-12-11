"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { ScholarProfile } from "@/lib/types";

const FOOTER_LINK_CLASS =
  "inline-flex w-full items-center min-h-[30px] py-0.5 lg:inline lg:w-auto lg:min-h-0 lg:py-0 hover:text-[#B89554] transition-colors duration-150";

const NAV_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/archive", label: "الأرشيف" },
  { href: "/books", label: "المكتبة" },
  { href: "/about", label: "عن الإرشاد" },
  { href: "/subscribe", label: "النشرة البريدية" },
] as const;

const ARCHIVE_LINKS = [
  { href: "/archive?category=articles", label: "المقالات" },
  { href: "/archive?category=essays", label: "المقالات الفكرية" },
  { href: "/archive?category=research", label: "البحوث والدراسات" },
  { href: "/archive?category=poetry", label: "الشعر" },
  { href: "/archive?category=reviews", label: "المراجعات" },
  { href: "/books", label: "المؤلفات" },
] as const;

const LEGAL_LINKS = [
  { href: "/privacy", label: "سياسة الخصوصية" },
  { href: "/terms", label: "شروط الاستخدام" },
] as const;

export function SiteFooter({ profile }: { profile: ScholarProfile }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="mt-12 relative overflow-hidden bg-[#76232C] text-[#FAF6EF] border-t-2 border-[#B89554]">
      {/* Subtle geometric lattice texture matching the design board */}
      <div
        aria-hidden="true"
        className="absolute inset-0 burgundy-lattice pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#B89554]/70 to-transparent pointer-events-none"
      />

      <div className="relative max-w-[1380px] 2xl:max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-5 md:py-8 lg:py-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-12 gap-x-5 gap-y-3 sm:gap-6 lg:gap-7 pb-3.5 lg:pb-5 border-b border-[#FAF6EF]/15">
          {/* Brand & Institutional Description */}
          <div className="col-span-2 sm:col-span-3 md:col-span-4 lg:col-span-5 pb-3 border-b border-[#FAF6EF]/12 sm:pb-0 sm:border-b-0 space-y-1 lg:space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[26px] lg:text-3xl font-extrabold text-[#FAF6EF] font-reading hover:text-[#EFE2D1] transition-colors duration-150"
            >
              <span>الإرشاد</span>
              <span className="w-2 h-2 rounded-full bg-[#B89554]" />
            </Link>
            <p className="text-sm text-[#FAF6EF]/80 leading-relaxed max-w-sm">
              {profile.tagline}
            </p>
          </div>

          {/* Main Navigation */}
          <div className="col-span-1 md:col-span-2 space-y-1 lg:space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">التنقل</h3>
            <ul className="space-y-0 lg:space-y-1.5 text-sm text-[#FAF6EF]/85">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Archive Categories */}
          <div className="col-span-1 md:col-span-3 space-y-1 lg:space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">أقسام الأرشيف</h3>
            <ul className="space-y-0 lg:space-y-1.5 text-sm text-[#FAF6EF]/85">
              {ARCHIVE_LINKS.map((item) => (
                <li key={`${item.href}-${item.label}`}>
                  <Link href={item.href} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div className="col-span-2 sm:col-span-1 md:col-span-3 lg:col-span-2 pt-3 border-t border-[#FAF6EF]/12 sm:pt-0 sm:border-t-0 space-y-1 lg:space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">البيانات القانونية</h3>
            <ul className="grid grid-cols-2 gap-x-5 sm:block space-y-0 sm:space-y-0.5 lg:space-y-1.5 text-sm text-[#FAF6EF]/85">
              {LEGAL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={FOOTER_LINK_CLASS}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-3 lg:pt-4 flex items-center justify-between gap-4 text-xs text-[#FAF6EF]/75">
          <p>© ٢٠٢٦ الإرشاد. جميع الحقوق محفوظة.</p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="العودة إلى الأعلى"
            className="w-10 h-10 lg:w-9 lg:h-9 shrink-0 rounded-lg border border-[#B89554]/50 bg-[#5C1820] text-[#FAF6EF] flex items-center justify-center hover:bg-[#B89554] hover:text-[#282421] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EF]"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
