import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

export function ArticleCard({
  item,
  compact = false,
}: {
  item: Publication;
  compact?: boolean;
}) {
  return (
    <article className="group rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/60 hover:bg-[#F8EBDD] hover:border-[#B51F28]/65 transition-all flex flex-col overflow-hidden">
      <Link
        href={`/articles/${item.slug}`}
        className="block p-3 pb-0"
      >
        <div className="overflow-hidden rounded-lg border border-[#D9C9B5]/80 aspect-[16/10] bg-[#F1E5D6]">
          <img
            src={item.coverImage}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </Link>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-block px-2 py-0.5 text-[10px] font-medium rounded border border-[#D9C9B5] bg-[#FBF3EA] text-[#6A5F55]">
              {getCategoryLabel(item.category)}
            </span>
            <span className="text-[11px] text-[#6A5F55]">
              {toArabicDigits(item.readingMinutes)} د قراءة
            </span>
          </div>

          <h3
            className={`font-bold text-[#B51F28] leading-snug font-reading group-hover:underline ${
              compact ? "text-base line-clamp-2" : "text-lg line-clamp-2"
            }`}
          >
            <Link href={`/articles/${item.slug}`}>{item.title}</Link>
          </h3>

          {!compact && (
            <p className="text-xs sm:text-sm text-[#24211E]/80 line-clamp-2 leading-relaxed">
              {item.excerpt}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#D9C9B5]/70 flex items-center justify-between gap-2 text-[11px] text-[#6A5F55]">
          <span>{formatArabicDate(item.publishedAt)}</span>
          <Link
            href={`/articles/${item.slug}`}
            className="inline-flex items-center gap-1 font-bold text-[#24211E] group-hover:text-[#B51F28] transition-colors"
          >
            <span>اقرأ المادة</span>
            <ArrowLeft className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
