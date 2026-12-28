"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp, Mail } from "lucide-react";
import { resolvePublicContactEmail } from "@/lib/constants";

export interface FooterBrandInfo {
  tagline: string;
  contactEmail: string;
}

const FOOTER_LINK_CLASS =
  "inline-flex w-full items-center min-h-[30px] py-0.5 lg:inline lg:w-auto lg:min-h-0 lg:py-0 hover:text-[#B89554] transition-colors duration-150";

const NAV_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/archive", label: "الأرشيف" },
  { href: "/books", label: "المكتبة" },
  { href: "/about", label: "عن مجلة مليبار الرقمية" },
  { href: "/subscribe", label: "اشترك في مجلة مليبار الرقمية" },
] as const;

const ARCHIVE_LINKS = [
  { href: "/archive?category=reviews", label: "مراجعات" },
  { href: "/archive?category=articles", label: "مقالات" },
  { href: "/archive?category=poetry", label: "قصائد" },
  { href: "/archive?category=stories", label: "قصص" },
  { href: "/archive?category=opinions", label: "آراء" },
] as const;

const LEGAL_LINKS = [
  { href: "/contact", label: "تواصل معنا" },
  { href: "/privacy", label: "سياسة الخصوصية" },
  { href: "/terms", label: "شروط الاستخدام" },
] as const;

export function SiteFooter({ info }: { info: FooterBrandInfo }) {
  const contactEmail = resolvePublicContactEmail(info.contactEmail);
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
              className="inline-flex items-center gap-2.5 text-2xl lg:text-3xl font-extrabold text-[#FAF6EF] font-reading hover:text-[#EFE2D1] transition-colors duration-150"
            >
              <span>مجلة مليبار الرقمية</span>
              <span className="w-2 h-2 rounded-full bg-[#B89554] shrink-0" />
            </Link>
            <p className="text-sm text-[#FAF6EF]/80 leading-relaxed max-w-sm">
              {info.tagline}
            </p>
            <a
              href={`mailto:${contactEmail}`}
              dir="ltr"
              className="inline-flex items-center gap-1.5 pt-1 text-xs sm:text-sm font-medium text-[#DFC79A] hover:text-[#FAF6EF] transition-colors duration-150 break-all"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{contactEmail}</span>
            </a>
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
          <div className="space-y-1">
            <p>© ٢٠٢٦ مجلة مليبار الرقمية. جميع الحقوق محفوظة.</p>
            <p className="text-[11px] text-[#FAF6EF]/65">
              تصميم وتطوير:{" "}
              <a
                href="https://creaftiq.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#DFC79A] hover:text-[#B89554] underline-offset-4 hover:underline transition-colors duration-150 focus-visible:outline-none focus-visible:underline"
              >
                فريق كريافتِق
              </a>
            </p>
          </div>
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
