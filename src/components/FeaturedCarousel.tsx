"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, ChevronLeft, ChevronRight, Clock, Sparkles } from "lucide-react";
import { EditorialImage } from "@/components/EditorialImage";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type { Publication } from "@/lib/types";

const KNOWN_EDITORIAL_RE =
  /^\/images\/(?:editorial\/)?(archive-library|essay-qalam|research-manuscripts|cover-heritage|cover-philosophy|cover-poetry|indian-madrasa-heritage|muhaddithat-manuscripts|hero-al-irshad-desk|about-sanctuary|banner-archive-shelves|banner-books-bindery|asala-muasara-dialogue|fajr-arches-poetry|slow-reading-desk|ethical-reason-scales|archival-editorial-dossier)\.jpg$/i;

const AUTO_ROTATE_MS = 4000;
const FADE_HALF_MS = 300; // 300ms fade-out + 300ms fade-in = 600ms calm sequential transition

function AdaptiveCarouselMedia({
  src,
  alt,
  priority = false,
  variant,
}: {
  src: string;
  alt: string;
  priority?: boolean;
  variant: "main" | "thumb";
}) {
  const cleanSrc = src.trim();
  const isKnownLocal = KNOWN_EDITORIAL_RE.test(cleanSrc);
  const [detected, setDetected] = useState<{
    src: string;
    fit: "cover" | "contain";
  } | null>(null);

  if (!cleanSrc) {
    return (
      <div
        aria-hidden="true"
        className="w-full h-full flex items-center justify-center bg-[#EFE2D1]/55 text-[#76232C]/25 font-reading font-bold select-none text-2xl sm:text-3xl"
      >
        مجلة مليبار الرقمية
      </div>
    );
  }

  const hoverScaleClass =
    variant === "thumb"
      ? "transition-transform duration-300 ease-out group-hover:scale-105"
      : "";

  if (isKnownLocal) {
    const isPortraitCover = /\/images\/cover-/i.test(src);
    return (
      <EditorialImage
        src={src}
        alt={alt}
        mode={isPortraitCover ? "contain" : "editorial"}
        priority={priority}
        useThumbPosition={variant === "thumb" && !isPortraitCover}
        className={`w-full h-full ${hoverScaleClass}`.trim()}
      />
    );
  }

  const activeFit =
    detected?.src === src ? detected.fit : "contain";

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={cleanSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : "auto"}
      onLoad={(e) => {
        const { naturalWidth, naturalHeight } = e.currentTarget;
        if (!naturalWidth || !naturalHeight) return;
        const ratio = naturalWidth / naturalHeight;
        // Keep portrait and square images uncropped via contain; fill widescreen images neatly.
        const fit =
          variant === "main"
            ? ratio >= 1.35
              ? "cover"
              : "contain"
            : ratio > 1.15
              ? "cover"
              : "contain";
        setDetected({ src, fit });
      }}
      className={`w-full h-full object-center ${hoverScaleClass} ${
        activeFit === "cover" ? "object-cover" : "object-contain"
      }`.trim()}
    />
  );
}

export function FeaturedCarousel({ items }: { items: Publication[] }) {
  const safeItems = items.slice(0, 4);
  const total = safeItems.length;

  const [displayIdx, setDisplayIdx] = useState(0);
  const [targetIdx, setTargetIdx] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [paused, setPaused] = useState(false);
  const [manualTick, setManualTick] = useState(0);

  const displayIdxRef = useRef(0);
  const targetIdxRef = useRef(0);
  const fadingRef = useRef(false);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  const transitionToSlide = useCallback(
    (nextIndex: number, isManual = false) => {
      if (total <= 1) return;
      const normalized = ((nextIndex % total) + total) % total;
      if (
        normalized === targetIdxRef.current &&
        !fadingRef.current &&
        normalized === displayIdxRef.current
      ) {
        return;
      }

      targetIdxRef.current = normalized;
      setTargetIdx(normalized);
      if (isManual) setManualTick((t) => t + 1);

      if (fadeTimerRef.current) {
        clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        displayIdxRef.current = normalized;
        fadingRef.current = false;
        setDisplayIdx(normalized);
        setIsFadingOut(false);
        return;
      }

      fadingRef.current = true;
      setIsFadingOut(true);

      fadeTimerRef.current = setTimeout(() => {
        fadeTimerRef.current = null;
        const resolvedIdx = targetIdxRef.current;
        displayIdxRef.current = resolvedIdx;
        setDisplayIdx(resolvedIdx);
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          fadingRef.current = false;
          setIsFadingOut(false);
        });
      }, FADE_HALF_MS);
    },
    [total]
  );

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (total <= 1 || paused) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const startTimer = () => {
      if (timer || document.hidden) return;
      timer = setInterval(() => {
        transitionToSlide(targetIdxRef.current + 1, false);
      }, AUTO_ROTATE_MS);
    };
    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) stopTimer();
      else startTimer();
    };
    startTimer();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [total, paused, manualTick, transitionToSlide]);

  if (total === 0) return null;

  const active = safeItems[displayIdx % total];
  const activeIdx = targetIdx % total;
  const companions = safeItems
    .map((item, i) => ({ item, i }))
    .filter(({ i }) => i !== activeIdx)
    .slice(0, 2);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Primary Wide Editorial Feature Card — strictly locked height across slides & image ratios */}
      <div className="lg:col-span-8 rounded-2xl border border-[#D5BE94]/80 bg-[#FFFDF9] overflow-hidden shadow-[0_12px_34px_rgba(40,36,33,0.06)] flex flex-col justify-between">
        <div
          className={`grid grid-cols-1 md:grid-cols-12 md:h-[310px] lg:h-[340px] transition-opacity duration-300 ease-in-out ${
            isFadingOut ? "opacity-0" : "opacity-100"
          }`}
        >
          {/* Fixed-dimension Artwork Column (container controls image, never vice versa) */}
          <div className="md:col-span-6 xl:col-span-7 relative h-[220px] sm:h-[250px] md:h-full overflow-hidden bg-[#FAF6EF]">
            <Link
              href={`/articles/${active.slug}`}
              prefetch={false}
              className="group block absolute inset-0 overflow-hidden bg-[#FAF6EF]"
            >
              <AdaptiveCarouselMedia
                src={active.coverImage}
                alt={active.title}
                priority={activeIdx === 0}
                variant="main"
              />
            </Link>
            {/* Soft edge blend into card body on desktop */}
            <span
              aria-hidden="true"
              className="hidden md:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#FFFDF9] via-[#FFFDF9]/45 to-transparent pointer-events-none"
            />
            <div className="absolute top-3.5 right-3.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#76232C] text-[#FAF6EF] text-[11px] font-bold shadow-sm">
              <Sparkles className="w-3 h-3 text-[#DFC79A]" />
              <span>{getCategoryLabel(active.category)}</span>
            </div>
          </div>

          {/* Editorial Content Column */}
          <div className="md:col-span-6 xl:col-span-5 h-[282px] sm:h-[268px] md:h-full p-5 sm:p-6 xl:p-7 flex flex-col justify-between gap-3 sm:gap-4 overflow-hidden">
            <div className="space-y-2.5 sm:space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#77716A]">
                {Boolean(active.publishedAt.trim()) && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#B89554]" />
                    {formatArabicDate(active.publishedAt)}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#244C3B]" />
                  {toArabicDigits(active.readingMinutes)} د قراءة
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl xl:text-[26px] font-extrabold text-[#282421] leading-[1.38] line-clamp-3 font-reading">
                <Link
                  href={`/articles/${active.slug}`}
                  prefetch={false}
                  className="animated-underline hover:text-[#76232C]"
                >
                  {active.title}
                </Link>
              </h3>

              <p className="text-xs sm:text-sm text-[#5E5750] leading-[1.85] line-clamp-2 xl:line-clamp-3 font-reading">
                {active.excerpt}
              </p>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3 shrink-0">
              <span className="text-xs font-bold text-[#76523B] truncate">
                {active.authorName}
              </span>
              <Link
                href={`/articles/${active.slug}`}
                className="group min-h-[44px] min-[1024px]:min-h-[40px] shrink-0 inline-flex items-center gap-1.5 px-4 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820] transition-colors duration-150 shadow-xs"
              >
                <span>قراءة المادة</span>
                <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Sleek Carousel Controls */}
        {total > 1 && (
          <div className="h-[68px] lg:h-[58px] flex items-center justify-between gap-4 px-5 sm:px-6 bg-[#EFE2D1]/35 border-t border-[#E3D8C9] shrink-0">
            <div className="flex items-center gap-1 min-[1024px]:gap-2">
              {safeItems.map((it, i) => (
                <button
                  key={it.id}
                  type="button"
                  aria-label={`عرض المادة المختارة ${toArabicDigits(i + 1)}`}
                  onClick={() => transitionToSlide(i, true)}
                  className="min-w-[24px] min-h-[44px] min-[1024px]:min-w-0 min-[1024px]:min-h-0 inline-flex items-center justify-center"
                >
                  <span
                    className={`block h-2 rounded-full transition-[width,background-color] duration-150 ease-out ${
                      i === activeIdx
                        ? "w-8 bg-[#76232C]"
                        : "w-2 bg-[#D5BE94] hover:bg-[#B89554]"
                    }`}
                  />
                </button>
              ))}
              <span className="text-[11px] font-bold text-[#77716A] mr-1 sm:mr-2 whitespace-nowrap shrink-0">
                {toArabicDigits(activeIdx + 1)} / {toArabicDigits(total)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="المادة السابقة"
                onClick={() => transitionToSlide(targetIdxRef.current - 1, true)}
                className="w-11 h-11 min-[1024px]:w-8 min-[1024px]:h-8 rounded-full border border-[#D5BE94] bg-[#FFFDF9] text-[#282421] flex items-center justify-center hover:border-[#76232C] hover:text-[#76232C] active:scale-95 transition-[transform,border-color,color] duration-150"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="المادة التالية"
                onClick={() => transitionToSlide(targetIdxRef.current + 1, true)}
                className="w-11 h-11 min-[1024px]:w-8 min-[1024px]:h-8 rounded-full border border-[#D5BE94] bg-[#FFFDF9] text-[#282421] flex items-center justify-center hover:border-[#76232C] hover:text-[#76232C] active:scale-95 transition-[transform,border-color,color] duration-150"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Companion Quick-Access Editorial Stack — fixed height independent of image or title length */}
      <div className="lg:col-span-4 flex flex-col gap-4">
        {companions.map(({ item, i }, idx) => (
          <div
            key={item.id}
            className={`group h-[144px] sm:h-[150px] lg:h-[192px] rounded-2xl border p-4 flex gap-4 items-center overflow-hidden transition-[transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md ${
              idx === 0
                ? "border-[#D5BE94]/80 bg-gradient-to-bl from-[#EFE2D1]/65 to-[#FFFDF9] hover:border-[#76232C]/50"
                : "border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#244C3B]/50"
            }`}
          >
            <Link
              href={`/articles/${item.slug}`}
              prefetch={false}
              className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-xl overflow-hidden border border-[#D5BE94]/70 shrink-0 bg-[#FAF6EF] block"
            >
              <span className="absolute inset-0 block overflow-hidden">
                <AdaptiveCarouselMedia
                  src={item.coverImage}
                  alt={item.title}
                  variant="thumb"
                />
              </span>
            </Link>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#244C3B]/10 text-[10px] font-bold text-[#244C3B] whitespace-nowrap">
                  {getCategoryLabel(item.category)}
                </span>
                <button
                  type="button"
                  onClick={() => transitionToSlide(i, true)}
                  className="min-h-[36px] min-[1024px]:min-h-0 px-1 text-[11px] font-bold text-[#B89554] hover:text-[#76232C] transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  معاينة هنا
                </button>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#282421] leading-snug line-clamp-2 font-reading">
                <Link
                  href={`/articles/${item.slug}`}
                  className="animated-underline hover:text-[#76232C]"
                >
                  {item.title}
                </Link>
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-[#77716A] truncate">
                <Clock className="w-3 h-3 text-[#B89554] shrink-0" />
                <span>{toArabicDigits(item.readingMinutes)} د</span>
                {Boolean(item.publishedAt.trim()) && (
                  <>
                    <span>•</span>
                    <span className="truncate">{formatArabicDate(item.publishedAt)}</span>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
