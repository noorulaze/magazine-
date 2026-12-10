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
    <article className="group flex flex-col justify-between pb-5 border-b border-[#E3D8C9] transition-colors">
      <div className="space-y-3">
        <Link
          href={`/articles/${item.slug}`}
          className="block overflow-hidden rounded-lg border border-[#E3D8C9] aspect-[16/10] bg-[#F1E7D9]"
        >
          <img
            src={item.coverImage}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="flex items-center justify-between gap-2 text-[11px] text-[#77716A]">
          <span className="font-bold text-[#76232C]">
            {getCategoryLabel(item.category)}
          </span>
          <span>{toArabicDigits(item.readingMinutes)} د قراءة</span>
        </div>

        <h3
          className={`font-bold text-[#282421] leading-snug font-reading group-hover:text-[#76232C] transition-colors ${
            compact ? "text-base line-clamp-2" : "text-lg line-clamp-2"
          }`}
        >
          <Link href={`/articles/${item.slug}`}>{item.title}</Link>
        </h3>

        {!compact && (
          <p className="text-xs sm:text-sm text-[#77716A] line-clamp-2 leading-relaxed">
            {item.excerpt}
          </p>
        )}
      </div>

      <div className="pt-3 mt-3 flex items-center justify-between gap-2 text-xs text-[#77716A]">
        <span>{formatArabicDate(item.publishedAt)}</span>
        <Link
          href={`/articles/${item.slug}`}
          className="inline-flex items-center gap-1 font-bold text-[#76232C] hover:underline"
        >
          <span>اقرأ المادة</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
