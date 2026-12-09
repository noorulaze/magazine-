"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { extractDateParts } from "@/lib/format";
import type { Publication } from "@/lib/types";

export function HomeArchiveSection({ items }: { items: Publication[] }) {
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filterCategories = [
    { slug: "all", label: "الكل" },
    ...CATEGORIES.filter((c) => c.slug !== "books"),
  ];

  const filtered =
    selectedCat === "all"
      ? items.slice(0, 6)
      : items.filter((item) => item.category === selectedCat).slice(0, 6);

  return (
    <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#D9C9B5]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#24211E]">
            الأرشيف الأدبي والفكري
          </h2>
          <p className="text-xs sm:text-sm text-[#6A5F55] mt-1">
            مقالات، دراسات، قصائد، وتأملات مرتبة زمنياً في سجل الأرشيف
          </p>
        </div>

        <Link
          href="/archive"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#B51F28] hover:underline self-start sm:self-auto"
        >
          <span>تصفح الأرشيف الكامل</span>
          <ArrowLeft className="w-4 h-4" />
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 py-4">
        {filterCategories.map((cat) => {
          const active = selectedCat === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCat(cat.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                active
                  ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                  : "bg-[#F8EBDD] border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* TURUQ Popular/Archive Timeline Rows */}
      <div className="space-y-4 mt-1">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6A5F55] rounded-xl border border-dashed border-[#D9C9B5]">
            لا توجد منشورات في هذا التصنيف حالياً.
          </div>
        ) : (
          filtered.map((item) => {
            const { day, monthYear } = extractDateParts(item.publishedAt);
            return (
              <Link
                key={item.id}
                href={`/articles/${item.slug}`}
                className="group grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-center p-4 sm:p-5 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/60 hover:bg-[#F8EBDD] hover:border-[#B51F28]/60 transition-all"
              >
                {/* Date Display Column */}
                <div className="md:col-span-2 flex md:flex-col items-baseline md:items-start gap-3 md:gap-0.5">
                  <span className="text-3xl sm:text-4xl font-extrabold text-[#24211E] leading-none">
                    {day}
                  </span>
                  <span className="text-xs text-[#6A5F55]">{monthYear}</span>
                  <span className="text-[11px] text-[#6A5F55] hidden md:block mt-1">
                    {item.authorName}
                  </span>
                </div>

                {/* Thumbnail */}
                <div className="md:col-span-3">
                  <div className="overflow-hidden rounded-lg border border-[#D9C9B5] aspect-[16/10] bg-[#F1E5D6]">
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                </div>

                {/* Title & Excerpt */}
                <div className="md:col-span-7 space-y-2">
                  <span className="inline-block px-2 py-0.5 text-[11px] rounded border border-[#D9C9B5] bg-[#FBF3EA] text-[#6A5F55]">
                    {getCategoryLabel(item.category)}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-[#B51F28] leading-snug font-reading group-hover:underline">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#24211E]/80 line-clamp-2 leading-relaxed">
                    {item.excerpt}
                  </p>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}
