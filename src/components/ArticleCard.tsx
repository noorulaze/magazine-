import React from "react";
import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

function getCategoryBadgeStyle(category: string): string {
  switch (category) {
    case "research":
    case "essays":
      return "bg-[#244C3B]/10 text-[#244C3B] border-[#244C3B]/25";
    case "poetry":
    case "reviews":
      return "bg-[#B96848]/15 text-[#8A4428] border-[#B96848]/30";
    default:
      return "bg-[#76232C]/10 text-[#76232C] border-[#76232C]/25";
  }
}

export function ArticleCard({
  item,
  compact = false,
}: {
  item: Publication;
  compact?: boolean;
}) {
  return (
    <article className="group rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#B89554] p-4 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(40,36,33,0.08)]">
      <div className="space-y-3">
        <Link
          href={`/articles/${item.slug}`}
          className="block overflow-hidden rounded-lg border border-[#E3D8C9] aspect-[16/10] bg-[#EFE2D1]"
        >
          <img
            src={item.coverImage}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`px-2.5 py-0.5 rounded-full border font-bold transition-colors ${getCategoryBadgeStyle(
              item.category
            )}`}
          >
            {getCategoryLabel(item.category)}
          </span>
          <span className="text-[#77716A] inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#B89554]" />
            {toArabicDigits(item.readingMinutes)} د قراءة
          </span>
        </div>

        <h3
          className={`font-bold text-[#282421] leading-snug font-reading ${
            compact ? "text-base line-clamp-2" : "text-lg line-clamp-2"
          }`}
        >
          <Link
            href={`/articles/${item.slug}`}
            className="animated-underline hover:text-[#76232C]"
          >
            {item.title}
          </Link>
        </h3>

        {!compact && (
          <p className="text-xs sm:text-sm text-[#77716A] line-clamp-2 leading-relaxed">
            {item.excerpt}
          </p>
        )}
      </div>

      <div className="pt-3 mt-3 border-t border-[#E3D8C9]/80 flex items-center justify-between gap-2 text-xs text-[#77716A]">
        <span>{formatArabicDate(item.publishedAt)}</span>
        <Link
          href={`/articles/${item.slug}`}
          className="inline-flex items-center gap-1 font-bold text-[#76232C] group-hover:gap-1.5 transition-all"
        >
          <span>اقرأ المادة</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
