"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

export function FeaturedCarousel({ items }: { items: Publication[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeItems = items.slice(0, 4);
  const total = safeItems.length;

  useEffect(() => {
    if (total <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % total);
    }, 6500);
    return () => clearInterval(timer);
  }, [total, paused]);

  if (total === 0) return null;

  const active = safeItems[activeIdx % total];
  const companions = safeItems
    .map((item, i) => ({ item, i }))
    .filter(({ i }) => i !== activeIdx)
    .slice(0, 2);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* Primary Asymmetric Feature Card */}
      <div className="lg:col-span-8 rounded-xl border border-[#D5BE94]/70 bg-[#FFFDF9] p-4 sm:p-6 shadow-[0_6px_26px_rgba(40,36,33,0.05)] flex flex-col justify-between">
        <div
          key={active.id}
          className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center animate-soft-fade"
        >
          <div className="md:col-span-6">
            <Link
              href={`/articles/${active.slug}`}
              className="group block overflow-hidden rounded-lg border border-[#E3D8C9] aspect-[16/11] bg-[#EFE2D1]"
            >
              <img
                src={active.coverImage}
                alt={active.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </Link>
          </div>

          <div className="md:col-span-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[#76232C] text-[#FAF6EF] font-bold">
                {getCategoryLabel(active.category)}
              </span>
              <span className="text-[#77716A] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#B89554]" />
                {toArabicDigits(active.readingMinutes)} د قراءة
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-extrabold text-[#282421] leading-[1.4] font-reading">
              <Link
                href={`/articles/${active.slug}`}
                className="animated-underline hover:text-[#76232C]"
              >
                {active.title}
              </Link>
            </h2>

            <p className="text-xs sm:text-sm text-[#77716A] leading-[1.85] line-clamp-3 font-reading">
              {active.excerpt}
            </p>

            <div className="pt-1 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#77716A]">
                {formatArabicDate(active.publishedAt)}
              </span>
              <Link
                href={`/articles/${active.slug}`}
                className="inline-flex items-center gap-1.5 font-bold text-[#76232C] hover:underline"
              >
                <span>قراءة المزيد</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Sleek Carousel Controls */}
        {total > 1 && (
          <div className="flex items-center justify-between gap-4 pt-4 mt-4 border-t border-[#E3D8C9]">
            <div className="flex items-center gap-1.5">
              {safeItems.map((it, i) => (
                <button
                  key={it.id}
                  type="button"
                  aria-label={`عرض المادة المختارة ${toArabicDigits(i + 1)}`}
                  onClick={() => setActiveIdx(i)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    i === activeIdx
                      ? "w-7 bg-[#76232C]"
                      : "w-2 bg-[#D5BE94] hover:bg-[#B89554]"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="المادة السابقة"
                onClick={() => setActiveIdx((p) => (p - 1 + total) % total)}
                className="w-8 h-8 rounded-full border border-[#E3D8C9] bg-[#FAF6EF] text-[#282421] flex items-center justify-center hover:border-[#76232C] hover:text-[#76232C] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="المادة التالية"
                onClick={() => setActiveIdx((p) => (p + 1) % total)}
                className="w-8 h-8 rounded-full border border-[#E3D8C9] bg-[#FAF6EF] text-[#282421] flex items-center justify-center hover:border-[#76232C] hover:text-[#76232C] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Companion Quick-Access Editorial Cards */}
      <div className="lg:col-span-4 flex flex-col gap-3.5 justify-between">
        {companions.map(({ item, i }) => (
          <div
            key={item.id}
            className="group flex-1 rounded-xl border border-[#E3D8C9] bg-[#EFE2D1]/50 hover:bg-[#FFFDF9] hover:border-[#B89554] p-3.5 flex gap-3.5 items-center transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm"
          >
            <Link
              href={`/articles/${item.slug}`}
              className="w-20 h-20 rounded-lg overflow-hidden border border-[#E3D8C9] shrink-0 bg-[#FAF6EF]"
            >
              <img
                src={item.coverImage}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </Link>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-[#244C3B]">
                  {getCategoryLabel(item.category)}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveIdx(i)}
                  className="text-[10px] font-bold text-[#B89554] hover:text-[#76232C]"
                >
                  معاينة
                </button>
              </div>
              <h3 className="text-sm font-bold text-[#282421] leading-snug line-clamp-2 font-reading">
                <Link
                  href={`/articles/${item.slug}`}
                  className="animated-underline hover:text-[#76232C]"
                >
                  {item.title}
                </Link>
              </h3>
              <span className="block text-[11px] text-[#77716A]">
                {formatArabicDate(item.publishedAt)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
