"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import type { ScholarProfile } from "@/lib/types";

export function SiteFooter({ profile }: { profile: ScholarProfile }) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const socials = [
    { label: "إكس", href: profile.socialX },
    { label: "إنستغرام", href: profile.socialInstagram },
    { label: "فيسبوك", href: profile.socialFacebook },
    { label: "تيليغرام", href: profile.socialTelegram },
  ].filter((s) => Boolean(s.href));

  return (
    <footer className="mt-16 border-t border-[#D9C9B5] bg-[#F8EBDD] text-[#24211E]">
      <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-[#D9C9B5]">
          <div>
            <Link
              href="/"
              className="text-3xl font-extrabold text-[#B51F28] font-reading"
            >
              الإرشاد
            </Link>
            <p className="text-sm text-[#6A5F55] mt-2 max-w-md leading-relaxed">
              {profile.tagline}
            </p>
          </div>

          <nav
            aria-label="روابط التذييل"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium"
          >
            <Link href="/" className="hover:text-[#B51F28] transition-colors">
              الرئيسية
            </Link>
            <Link href="/archive" className="hover:text-[#B51F28] transition-colors">
              الأرشيف
            </Link>
            <Link href="/articles" className="hover:text-[#B51F28] transition-colors">
              المقالات
            </Link>
            <Link href="/books" className="hover:text-[#B51F28] transition-colors">
              الكتب
            </Link>
            <Link href="/research" className="hover:text-[#B51F28] transition-colors">
              البحوث
            </Link>
            <Link href="/poetry" className="hover:text-[#B51F28] transition-colors">
              الشعر
            </Link>
            <Link href="/about" className="hover:text-[#B51F28] transition-colors">
              من نحن
            </Link>
          </nav>

          {socials.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-full border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6A5F55]">
          <p>
            © ٢٠٢٦ الإرشاد — جميع الحقوق محفوظة • نصوص العرض الحالية نماذج تحريرية قابلة للتعديل
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="العودة إلى الأعلى"
            className="w-9 h-9 rounded-full bg-[#B51F28] text-[#F8EBDD] flex items-center justify-center hover:bg-[#96171F] transition-colors shadow-sm"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </div>
    </footer>
  );
}
