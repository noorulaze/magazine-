import React, { memo } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock } from "lucide-react";
import { EditorialImage } from "@/components/EditorialImage";
import { getCategoryLabel, resolvePublicCategorySlug } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

function getCategoryBadgeStyle(category: string): string {
  switch (resolvePublicCategorySlug(category)) {
    case "reviews":
    case "opinions":
      return "bg-[#244C3B]/10 text-[#244C3B] border-[#244C3B]/25";
    case "poetry":
      return "bg-[#B96848]/15 text-[#8A4428] border-[#B96848]/35";
    case "stories":
      return "bg-[#B89554]/18 text-[#76523B] border-[#B89554]/40";
    default:
      return "bg-[#76232C]/10 text-[#76232C] border-[#76232C]/25";
  }
}

export const ArticleCard = memo(function ArticleCard({
  item,
  compact = false,
  variant = "default",
}: {
  item: Publication;
  compact?: boolean;
  variant?: "default" | "featured-tall" | "horizontal" | "typographic";
}) {
  if (variant === "horizontal") {
    return (
      <article className="group rounded-2xl border border-[#D5BE94]/70 bg-[#FFFDF9] hover:border-[#B89554] overflow-hidden grid grid-cols-1 sm:grid-cols-12 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(40,36,33,0.08)]">
        <Link
          href={`/articles/${item.slug}`}
          prefetch={false}
          className="sm:col-span-5 relative overflow-hidden bg-[#FAF6EF] aspect-[16/10] sm:aspect-auto sm:min-h-[220px] sm:h-full block"
        >
          <div className="w-full h-full sm:absolute sm:inset-0">
            <EditorialImage
              src={item.coverImage}
              alt={item.title}
              mode="editorial"
              className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105"
            />
          </div>
          <span
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#FFFDF9] via-[#FFFDF9]/40 to-transparent pointer-events-none"
          />
        </Link>

        <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span
                className={`px-2.5 py-0.5 rounded-full border font-bold ${getCategoryBadgeStyle(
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

            <h3 className="text-lg xl:text-xl font-extrabold text-[#282421] leading-snug font-reading line-clamp-2">
              <Link
                href={`/articles/${item.slug}`}
                prefetch={false}
                className="animated-underline hover:text-[#76232C]"
              >
                {item.title}
              </Link>
            </h3>

            <p className="text-xs sm:text-sm text-[#77716A] line-clamp-2 leading-relaxed">
              {item.excerpt}
            </p>
          </div>

          <div className="pt-3 border-t border-[#E3D8C9]/80 flex items-center justify-between gap-2 text-xs text-[#77716A]">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#B89554]" />
              {formatArabicDate(item.publishedAt)}
            </span>
            <Link
              href={`/articles/${item.slug}`}
              className="inline-flex items-center gap-1 min-h-[44px] min-[1024px]:min-h-0 font-bold text-[#76232C]"
            >
              <span>قراءة المادة</span>
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  if (variant === "typographic") {
    return (
      <article className="group rounded-2xl border border-[#D5BE94] bg-gradient-to-br from-[#EFE2D1]/70 via-[#FFFDF9] to-[#FAF6EF] hover:border-[#76232C]/50 p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-[transform,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_14px_28px_rgba(40,36,33,0.08)] border-r-4 border-r-[#B96848]">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 flex-1">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getCategoryBadgeStyle(
                  item.category
                )}`}
              >
                {getCategoryLabel(item.category)}
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-[#282421] leading-snug font-reading line-clamp-2">
                <Link
                  href={`/articles/${item.slug}`}
                  prefetch={false}
                  className="animated-underline hover:text-[#76232C]"
                >
                  {item.title}
                </Link>
              </h3>
            </div>
            {Boolean(item.coverImage.trim()) && (
              <Link
                href={`/articles/${item.slug}`}
                prefetch={false}
                className="w-20 h-20 rounded-xl overflow-hidden border border-[#D5BE94] shrink-0 bg-[#FAF6EF]"
              >
                <EditorialImage
                  src={item.coverImage}
                  alt={item.title}
                  mode="editorial"
                  useThumbPosition
                  className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105"
                />
              </Link>
            )}
          </div>

          <p className="text-xs text-[#282421]/75 line-clamp-2 leading-relaxed font-reading">
            {item.excerpt}
          </p>
        </div>

        <div className="pt-2.5 border-t border-[#D5BE94]/50 flex items-center justify-between gap-2 text-[11px] text-[#77716A]">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3 text-[#244C3B]" />
            {toArabicDigits(item.readingMinutes)} د{item.publishedAt.trim() ? ` • ${formatArabicDate(item.publishedAt)}` : ""}
          </span>
          <Link
            href={`/articles/${item.slug}`}
            className="inline-flex items-center gap-1 min-h-[44px] min-[1024px]:min-h-0 font-bold text-[#76232C]"
          >
            <span>اقرأ</span>
            <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </article>
    );
  }

  const isTall = variant === "featured-tall";

  return (
    <article
      className={`group rounded-2xl border bg-[#FFFDF9] hover:border-[#B89554] flex flex-col justify-between transition-[transform,border-color] duration-200 ease-out hover:-translate-y-1 hover:shadow-[0_16px_32px_rgba(40,36,33,0.08)] overflow-hidden ${
        isTall
          ? "border-[#D5BE94]/80 border-t-4 border-t-[#244C3B] p-4 sm:p-5"
          : "border-[#E3D8C9] p-4"
      }`}
    >
      <div className="space-y-3.5">
        {Boolean(item.coverImage.trim()) && (
          <Link
            href={`/articles/${item.slug}`}
            prefetch={false}
            className={`block overflow-hidden rounded-xl border border-[#E3D8C9] bg-[#FAF6EF] ${
              isTall ? "aspect-[16/11] lg:aspect-[4/3]" : "aspect-[16/10]"
            }`}
          >
            <EditorialImage
              src={item.coverImage}
              alt={item.title}
              mode="editorial"
              className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105"
            />
          </Link>
        )}

        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span
            className={`px-2.5 py-0.5 rounded-full border font-bold ${getCategoryBadgeStyle(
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
          className={`font-extrabold text-[#282421] leading-snug font-reading ${
            isTall
              ? "text-xl xl:text-2xl line-clamp-2"
              : compact
                ? "text-base line-clamp-2"
                : "text-lg line-clamp-2"
          }`}
        >
          <Link
            href={`/articles/${item.slug}`}
            prefetch={false}
            className="animated-underline hover:text-[#76232C]"
          >
            {item.title}
          </Link>
        </h3>

        {!compact && (
          <p
            className={`text-xs sm:text-sm text-[#77716A] leading-relaxed ${
              isTall ? "line-clamp-3 font-reading" : "line-clamp-2"
            }`}
          >
            {item.excerpt}
          </p>
        )}
      </div>

      <div className="pt-3.5 mt-4 border-t border-[#E3D8C9]/80 flex items-center justify-between gap-2 text-xs text-[#77716A]">
        <span>{formatArabicDate(item.publishedAt)}</span>
        <Link
          href={`/articles/${item.slug}`}
          className={`inline-flex items-center gap-1 font-bold transition-colors duration-150 ${
            isTall
              ? "min-h-[44px] min-[1024px]:min-h-0 px-4 min-[1024px]:px-3.5 py-2 min-[1024px]:py-1.5 rounded-full bg-[#244C3B] text-[#FAF6EF] hover:bg-[#19362A]"
              : "min-h-[44px] min-[1024px]:min-h-0 text-[#76232C]"
          }`}
        >
          <span>اقرأ المادة</span>
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
});
