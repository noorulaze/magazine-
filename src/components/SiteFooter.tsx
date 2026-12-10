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
    <footer className="mt-10 border-t border-[#E3D8C9] bg-[#F1E7D9]/55 text-[#282421]">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-7 pb-7 border-b border-[#E3D8C9]">
          {/* Brand & Description */}
          <div className="sm:col-span-2 md:col-span-5 space-y-2.5">
            <Link
              href="/"
              className="text-3xl font-extrabold text-[#76232C] font-reading inline-block"
            >
              الإرشاد
            </Link>
            <p className="text-sm text-[#77716A] leading-relaxed max-w-sm">
              {profile.tagline}
            </p>
          </div>

          {/* Main Navigation */}
          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold text-[#282421]">التنقل</h3>
            <ul className="space-y-1.5 text-sm text-[#77716A]">
              <li>
                <Link href="/" className="hover:text-[#76232C] transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/archive" className="hover:text-[#76232C] transition-colors">
                  الأرشيف
                </Link>
              </li>
              <li>
                <Link href="/books" className="hover:text-[#76232C] transition-colors">
                  المكتبة
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#76232C] transition-colors">
                  عن الإرشاد
                </Link>
              </li>
            </ul>
          </div>

          {/* Archive Categories */}
          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-bold text-[#282421]">أقسام الأرشيف</h3>
            <ul className="space-y-1.5 text-sm text-[#77716A]">
              <li>
                <Link
                  href="/archive?category=articles"
                  className="hover:text-[#76232C] transition-colors"
                >
                  المقالات
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=essays"
                  className="hover:text-[#76232C] transition-colors"
                >
                  المقالات الفكرية
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=research"
                  className="hover:text-[#76232C] transition-colors"
                >
                  البحوث والدراسات
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=poetry"
                  className="hover:text-[#76232C] transition-colors"
                >
                  الشعر
                </Link>
              </li>
              <li>
                <Link
                  href="/archive?category=reviews"
                  className="hover:text-[#76232C] transition-colors"
                >
                  المراجعات
                </Link>
              </li>
              <li>
                <Link
                  href="/books"
                  className="hover:text-[#76232C] transition-colors"
                >
                  المؤلفات
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-xs font-bold text-[#282421]">البيانات القانونية</h3>
            <ul className="space-y-1.5 text-sm text-[#77716A]">
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-[#76232C] transition-colors"
                >
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-[#76232C] transition-colors"
                >
                  شروط الاستخدام
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-5 flex items-center justify-between gap-4 text-xs text-[#77716A]">
          <p>© ٢٠٢٦ الإرشاد. جميع الحقوق محفوظة.</p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="العودة إلى الأعلى"
            className="w-9 h-9 rounded-lg border border-[#E3D8C9] bg-[#FAF6EF] text-[#76232C] flex items-center justify-center hover:bg-[#76232C] hover:text-[#FAF6EF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
