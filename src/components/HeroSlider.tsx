"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

export function HeroSlider({ items }: { items: Publication[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeItems = items.length > 0 ? items : [];
  const total = safeItems.length;

  useEffect(() => {
    if (total <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % total);
    }, 6500);
    return () => clearInterval(timer);
  }, [total, paused]);

  if (total === 0) return null;

  const current = safeItems[index % total];
  const progressPercent = ((index + 1) / total) * 100;

  const goPrev = () => setIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setIndex((prev) => (prev + 1) % total);

  return (
    <section
      aria-label="المختارات الافتتاحية"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-8 lg:p-10 shadow-[0_2px_18px_rgba(36,33,30,0.03)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
        {/* Editorial Content Column (Start / Right in RTL) */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-6 order-2 lg:order-1">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-block px-2.5 py-0.5 text-xs font-medium rounded border border-[#D9C9B5] bg-[#F8EBDD] text-[#6A5F55]">
                {getCategoryLabel(current.category)}
              </span>
              <span className="text-xs text-[#6A5F55]">
                إصدار مختار
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[38px] font-bold text-[#B51F28] leading-[1.35] font-reading">
              <Link
                href={`/articles/${current.slug}`}
                className="hover:underline decoration-[#B51F28]/40 underline-offset-8"
              >
                {current.title}
              </Link>
            </h1>

            <p className="text-sm sm:text-base text-[#24211E]/85 leading-[1.9] line-clamp-3 font-reading">
              {current.excerpt}
            </p>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#6A5F55] pt-1">
              <span className="font-medium text-[#24211E]">
                {current.authorName}
              </span>
              <span>|</span>
              <span>{formatArabicDate(current.publishedAt)}</span>
            </div>
          </div>

          {/* TURUQ Slide Counter + Progress Bar + Arrow Controls */}
          <div className="flex items-center gap-4 pt-3 border-t border-[#D9C9B5]/80">
            <div className="flex items-baseline gap-1 text-sm font-bold shrink-0">
              <span className="text-xl text-[#24211E]">
                {toArabicDigits(index + 1 < 10 ? `0${index + 1}` : index + 1)}
              </span>
              <span className="text-xs text-[#6A5F55]">
                / {toArabicDigits(total < 10 ? `0${total}` : total)}
              </span>
            </div>

            <div className="flex-1 h-[3px] bg-[#D9C9B5]/70 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B51F28] transition-all duration-500 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={goPrev}
                aria-label="الشريحة السابقة"
                className="w-8 h-8 rounded bg-[#B51F28] text-[#F8EBDD] flex items-center justify-center hover:bg-[#96171F] transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="الشريحة التالية"
                className="w-8 h-8 rounded bg-[#B51F28] text-[#F8EBDD] flex items-center justify-center hover:bg-[#96171F] transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Visual Editorial Artwork Column (End / Left in RTL) */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <Link
            href={`/articles/${current.slug}`}
            className="group block overflow-hidden rounded-xl border border-[#D9C9B5] bg-[#F1E5D6] aspect-[16/10]"
          >
            <img
              src={current.coverImage}
              alt={current.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
