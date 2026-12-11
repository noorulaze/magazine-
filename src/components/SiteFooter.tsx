"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { ScholarProfile } from "@/lib/types";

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

      <div className="relative max-w-[1380px] 2xl:max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-8 sm:py-10">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-12 gap-6 sm:gap-7 pb-5 border-b border-[#FAF6EF]/15">
          {/* Brand & Institutional Description */}
          <div className="col-span-2 sm:col-span-3 md:col-span-5 space-y-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-3xl font-extrabold text-[#FAF6EF] font-reading hover:text-[#EFE2D1] transition-colors duration-150"
            >
              <span>الإرشاد</span>
              <span className="w-2 h-2 rounded-full bg-[#B89554]" />
            </Link>
            <p className="text-sm text-[#FAF6EF]/80 leading-relaxed max-w-sm">
              {profile.tagline}
            </p>
          </div>

          {/* Main Navigation */}
          <div className="col-span-1 md:col-span-2 space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">التنقل</h3>
            <ul className="space-y-1 min-[1024px]:space-y-1.5 text-sm text-[#FAF6EF]/85">
              <li>
                <Link href="/" className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/archive" className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150">
                  الأرشيف
                </Link>
              </li>
              <li>
                <Link href="/books" className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150">
                  المكتبة
                </Link>
              </li>
              <li>
                <Link href="/about" className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150">
                  عن الإرشاد
                </Link>
              </li>
              <li>
                <Link href="/subscribe" className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150">
                  النشرة البريدية
                </Link>
              </li>
            </ul>
          </div>

          {/* Archive Categories */}
          <div className="col-span-1 md:col-span-3 space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">أقسام الأرشيف</h3>
            <ul className="space-y-1 min-[1024px]:space-y-1.5 text-sm text-[#FAF6EF]/85">
              <li>
                <Link
                  href="/archive?category=articles"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  المقالات
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=essays"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  المقالات الفكرية
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=research"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  البحوث والدراسات
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=poetry"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  الشعر
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=reviews"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  المراجعات
                </Link>
              </li>
              <li>
                <Link
                  href="/books"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  المؤلفات
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="col-span-2 sm:col-span-1 md:col-span-2 space-y-2">
            <h3 className="text-xs font-bold text-[#B89554]">البيانات القانونية</h3>
            <ul className="flex flex-wrap gap-x-6 sm:block space-y-0 sm:space-y-1 min-[1024px]:space-y-1.5 text-sm text-[#FAF6EF]/85">
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex items-center min-h-[38px] min-[1024px]:min-h-0 min-[1024px]:inline hover:text-[#B89554] transition-colors duration-150"
                >
                  شروط الاستخدام
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-4 flex items-center justify-between gap-4 text-xs text-[#FAF6EF]/75">
          <p>© ٢٠٢٦ الإرشاد. جميع الحقوق محفوظة.</p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="العودة إلى الأعلى"
            className="w-11 h-11 min-[1024px]:w-9 min-[1024px]:h-9 rounded-lg border border-[#B89554]/50 bg-[#5C1820] text-[#FAF6EF] flex items-center justify-center hover:bg-[#B89554] hover:text-[#282421] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FAF6EF]"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
