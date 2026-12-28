"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Maximize2,
  Minimize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { getCategoryLabel } from "@/lib/constants";
import { toArabicDigits } from "@/lib/format";
import {
  paginatePublicationForBook,
  type BookPageItem,
} from "@/lib/book-paginator";
import type { Publication } from "@/lib/types";

interface ArabicBookReaderProps {
  article: Publication;
  safeContentHtml: string;
  onClose: () => void;
}

interface FlipState {
  dir: "next" | "prev";
  fromIndex: number;
  toIndex: number;
}

function PageSurface({
  page,
  articleTitle,
  totalPages,
  side,
  fontSizePx,
  isSpread,
  onFootnoteJump,
}: {
  page: BookPageItem | null;
  articleTitle: string;
  totalPages: number;
  side: "right" | "left" | "single";
  fontSizePx: number;
  isSpread: boolean;
  onFootnoteJump?: (targetId: string) => void;
}) {
  const gutterShadow =
    side === "right"
      ? "inset 18px 0 28px -18px rgba(40, 36, 33, 0.22)"
      : side === "left"
        ? "inset -18px 0 28px -18px rgba(40, 36, 33, 0.22)"
        : "inset -12px 0 22px -16px rgba(40, 36, 33, 0.16)";

  const paperBg =
    side === "right"
      ? "linear-gradient(to left, #FFFDF8 0%, #FAF6EF 86%, #EFE2D1 100%)"
      : side === "left"
        ? "linear-gradient(to right, #FFFDF8 0%, #FAF6EF 86%, #EFE2D1 100%)"
        : "linear-gradient(to right, #FFFDF8 0%, #FAF6EF 90%, #F2E6D6 100%)";

  const handleContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement | null)?.closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href") || "";
    if (href.startsWith("#") && href.length > 1 && onFootnoteJump) {
      e.preventDefault();
      e.stopPropagation();
      onFootnoteJump(href.slice(1));
    }
  };

  if (!page) {
    return (
      <div
        className="relative w-full h-full flex flex-col justify-between p-6 sm:p-8 select-none"
        style={{ background: paperBg, boxShadow: gutterShadow }}
      >
        <div className="text-[11px] font-sans text-[#77716A]/70 text-center">
          مجلة مليبار الرقمية
        </div>
        <div className="my-auto text-center space-y-3 px-4">
          <div className="w-10 h-0.5 bg-[#B89554]/70 mx-auto" />
          <p className="font-reading text-base font-bold text-[#76232C]/85">
            تمّت المادة بحمد الله
          </p>
          <p className="font-sans text-xs text-[#77716A]">
            الأرشيف الرقمي — مجلة مليبار الرقمية
          </p>
          <div className="w-10 h-0.5 bg-[#B89554]/70 mx-auto" />
        </div>
        <div className="text-[11px] font-sans text-[#77716A]/60 text-center">
          —
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className={`relative w-full h-full flex flex-col justify-between ${
        isSpread ? "px-7 pt-5 pb-6" : "px-5 pt-4 pb-5 sm:px-7 sm:pt-5 sm:pb-6"
      }`}
      style={{ background: paperBg, boxShadow: gutterShadow }}
    >
      {/* Subtle top running header */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#D5BE94]/45 text-[10.5px] font-sans text-[#77716A] shrink-0">
        <span className="truncate font-medium">
          {page.isTitlePage ? "مجلة مليبار الرقمية — الأرشيف الأدبي" : articleTitle}
        </span>
        {side !== "single" && (
          <span className="text-[#B89554] font-bold shrink-0">
            {side === "right" ? "يمين" : "يسار"}
          </span>
        )}
      </div>

      {/* Live Selectable Arabic Content Area */}
      <div
        onClick={handleContentClick}
        className="editorial-book-prose flex-1 min-h-0 overflow-y-auto select-text pr-0.5"
        style={{ "--book-font-size": `${fontSizePx}px` } as React.CSSProperties}
        dangerouslySetInnerHTML={{ __html: page.html }}
      />

      {/* Bottom Arabic Page Number Footer */}
      <div className="pt-2 mt-2 border-t border-[#D5BE94]/40 flex items-center justify-between text-[11px] font-sans text-[#77716A] shrink-0">
        <span className="text-[#B89554]/90 font-medium">مجلة مليبار الرقمية</span>
        <span className="font-bold text-[#282421]/80">
          {toArabicDigits(page.pageNumber)} / {toArabicDigits(totalPages)}
        </span>
      </div>
    </div>
  );
}

export function ArabicBookReader({
  article,
  safeContentHtml,
  onClose,
}: ArabicBookReaderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 800,
  }));
  const [fontSizePx, setFontSizePx] = useState<number>(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 16 : 17
  );
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [flipState, setFlipState] = useState<FlipState | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Measure viewport cleanly for Desktop / Tablet / Mobile adaptation
  useEffect(() => {
    const updateSize = () => {
      setViewport({
        w: window.innerWidth,
        h: window.innerHeight,
      });
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Lock root and body scroll while book modal is active
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Sync fullscreen status
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Responsive book geometry calculation
  const metrics = useMemo(() => {
    const { w, h } = viewport;
    const isSpread = w >= 960 && w >= h * 0.92;

    if (isSpread) {
      const leafWidth = Math.min(490, Math.max(360, Math.floor((w - 130) / 2)));
      const leafHeight = Math.min(650, Math.max(430, h - 172));
      return {
        isSpread: true,
        leafWidth,
        leafHeight,
        contentWidth: leafWidth - 62, // px-7 * 2 + breathing margin
        contentHeight: leafHeight - 116, // outer padding + running header + footer + safety
      };
    }

    const isSmallMobile = w < 640;
    const leafWidth = isSmallMobile
      ? Math.min(430, Math.max(280, w - 24))
      : Math.min(540, Math.max(360, w - 72));
    const leafHeight = isSmallMobile
      ? Math.min(580, Math.max(370, h - 158))
      : Math.min(670, Math.max(440, h - 172));

    return {
      isSpread: false,
      leafWidth,
      leafHeight,
      contentWidth: leafWidth - (isSmallMobile ? 44 : 60),
      contentHeight: leafHeight - (isSmallMobile ? 104 : 112),
    };
  }, [viewport]);

  // Dynamically paginate real HTML blocks once Arabic fonts & layout geometry are ready
  const [pages, setPages] = useState<BookPageItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function computePages() {
      if (typeof document !== "undefined" && document.fonts?.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font readiness fallback
        }
      }
      if (cancelled) return;
      const computed = paginatePublicationForBook({
        article,
        safeContentHtml,
        pageContentWidth: metrics.contentWidth,
        pageContentHeight: metrics.contentHeight,
        fontSizePx,
      });
      if (!cancelled) {
        setPages(computed);
      }
    }
    computePages();
    return () => {
      cancelled = true;
    };
  }, [
    article,
    safeContentHtml,
    metrics.contentWidth,
    metrics.contentHeight,
    fontSizePx,
  ]);

  const totalPages = Math.max(1, pages.length);
  const step = metrics.isSpread ? 2 : 1;
  const activeIndex = metrics.isSpread
    ? Math.floor(Math.min(currentPageIndex, totalPages - 1) / 2) * 2
    : Math.min(currentPageIndex, totalPages - 1);

  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex + step < totalPages;

  const completeFlip = useCallback((nextIdx: number) => {
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    setCurrentPageIndex(nextIdx);
    setFlipState(null);
  }, []);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    };
  }, []);

  const turnNext = useCallback(() => {
    if (flipState || !hasNext) return;
    const toIndex = Math.min(activeIndex + step, totalPages - 1);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCurrentPageIndex(toIndex);
      return;
    }
    setFlipState({ dir: "next", fromIndex: activeIndex, toIndex });
    flipTimerRef.current = setTimeout(
      () => completeFlip(toIndex),
      metrics.isSpread ? 430 : 370
    );
  }, [flipState, hasNext, activeIndex, step, totalPages, metrics.isSpread, completeFlip]);

  const turnPrev = useCallback(() => {
    if (flipState || !hasPrev) return;
    const toIndex = Math.max(0, activeIndex - step);
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setCurrentPageIndex(toIndex);
      return;
    }
    setFlipState({ dir: "prev", fromIndex: activeIndex, toIndex });
    flipTimerRef.current = setTimeout(
      () => completeFlip(toIndex),
      metrics.isSpread ? 430 : 370
    );
  }, [flipState, hasPrev, activeIndex, step, metrics.isSpread, completeFlip]);

  const jumpToFootnotePage = useCallback(
    (targetId: string) => {
      if (flipState) return;
      const foundIdx = pages.findIndex(
        (p) =>
          p.html.includes(`id="${targetId}"`) ||
          p.html.includes(`id='${targetId}'`)
      );
      if (foundIdx >= 0) {
        const aligned = metrics.isSpread ? Math.floor(foundIdx / 2) * 2 : foundIdx;
        setCurrentPageIndex(aligned);
      }
    },
    [flipState, pages, metrics.isSpread]
  );

  // Fullscreen toggling
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial on restricted browsers
    }
  }, []);

  // Keyboard navigation strictly respecting Arabic RTL:
  // ArrowLeft = Next page (Right -> Left reading progress)
  // ArrowRight = Previous page (Left -> Right return)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        turnNext();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        turnPrev();
      } else if (e.key === "Escape") {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [turnNext, turnPrev, onClose]);

  // Mobile touch horizontal swipe handling (leaves vertical scrolling free via pan-y)
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;
    if (window.getSelection()?.toString()) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;

    // Require intentional horizontal swipe strictly larger than vertical pan
    if (Math.abs(dx) < 42 || Math.abs(dx) <= Math.abs(dy) * 1.25) return;

    // In RTL reading flow: swiping right-to-left (dx < 0) advances forward to Next page;
    // swiping left-to-right (dx > 0) flips back to Previous page.
    if (dx < 0) {
      turnNext();
    } else {
      turnPrev();
    }
  };

  const progressPct = Math.min(
    100,
    Math.max(
      1,
      Math.round(((activeIndex + step) / Math.max(1, totalPages)) * 100)
    )
  );

  const pageRangeLabel = metrics.isSpread
    ? activeIndex + 1 < totalPages
      ? `الصفحتان ${toArabicDigits(activeIndex + 1)}–${toArabicDigits(activeIndex + 2)} من ${toArabicDigits(totalPages)}`
      : `الصفحة ${toArabicDigits(activeIndex + 1)} من ${toArabicDigits(totalPages)}`
    : `الصفحة ${toArabicDigits(activeIndex + 1)} من ${toArabicDigits(totalPages)}`;

  // Compute exact front/back sheets for Spread 3D flip
  const baseRightPage =
    metrics.isSpread && flipState?.dir === "next"
      ? pages[flipState.toIndex] ?? null
      : pages[activeIndex] ?? null;
  const baseLeftPage =
    metrics.isSpread && flipState?.dir === "prev"
      ? pages[flipState.toIndex + 1] ?? null
      : metrics.isSpread
        ? pages[activeIndex + 1] ?? null
        : null;

  const flipFrontPage =
    metrics.isSpread && flipState
      ? flipState.dir === "next"
        ? pages[flipState.fromIndex] ?? null
        : pages[flipState.toIndex] ?? null
      : null;

  const flipBackPage =
    metrics.isSpread && flipState
      ? flipState.dir === "next"
        ? pages[flipState.toIndex + 1] ?? null
        : pages[flipState.fromIndex + 1] ?? null
      : null;

  const readerContent = (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`قارئ الكتاب: ${article.title}`}
      dir="rtl"
      className="fixed inset-0 h-dvh w-full z-[100] flex flex-col justify-between bg-[#1F1A17] text-[#FAF6EF] select-none overflow-hidden"
    >
      {/* Subtle warm radial ambient desk lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(184,149,84,0.12)_0%,rgba(31,26,23,0.94)_72%)]"
      />

      {/* Minimal Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-3 sm:px-6 py-2.5 border-b border-[#FAF6EF]/10 bg-[#1B1614]/90 backdrop-blur-xs">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="خروج من وضع الكتاب"
            className="min-h-[44px] sm:min-h-[38px] px-3 rounded-lg border border-[#FAF6EF]/15 bg-[#2B2420] hover:bg-[#76232C] hover:border-[#76232C] text-xs font-bold text-[#FAF6EF] inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
            <span>خروج</span>
          </button>

          <div className="min-w-0 flex items-center gap-2">
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-[#76232C] text-[10px] font-bold text-[#FAF6EF] shrink-0">
              {getCategoryLabel(article.category)}
            </span>
            <h2 className="text-xs sm:text-sm font-bold text-[#FAF6EF]/95 truncate font-reading">
              {article.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="تصغير الخط"
            onClick={() => setFontSizePx((s) => Math.max(14, s - 1))}
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#FAF6EF]/15 bg-[#2B2420] hover:border-[#B89554] text-[#FAF6EF]/90 inline-flex items-center justify-center transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="تكبير الخط"
            onClick={() => setFontSizePx((s) => Math.min(22, s + 1))}
            className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg border border-[#FAF6EF]/15 bg-[#2B2420] hover:border-[#B89554] text-[#FAF6EF]/90 inline-flex items-center justify-center transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
            className="min-h-[40px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-lg border border-[#FAF6EF]/15 bg-[#2B2420] hover:border-[#B89554] text-xs font-bold text-[#FAF6EF]/90 inline-flex items-center gap-1.5 transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden md:inline">
              {isFullscreen ? "إنهاء ملء الشاشة" : "ملء الشاشة"}
            </span>
          </button>
        </div>
      </header>

      {/* Main 3D Book Desk Stage */}
      <main
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative z-10 flex-1 flex items-center justify-center px-2 sm:px-6 py-3 sm:py-4 min-h-0"
        style={{ perspective: "2200px", touchAction: "pan-y" }}
      >
        {metrics.isSpread ? (
          /* Desktop / Wide Tablet Two-Page Arabic Book Spread */
          <div
            className="relative rounded-xl p-2 sm:p-2.5 bg-[#541920] border border-[#B89554]/45 shadow-[0_28px_65px_rgba(0,0,0,0.62)]"
            style={{
              width: `${metrics.leafWidth * 2 + 24}px`,
              height: `${metrics.leafHeight + 20}px`,
              transformStyle: "preserve-3d",
            }}
          >
            {/* Outer layered paper stack deckle ridges (Right & Left) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 bottom-3 right-1.5 w-2 rounded-r bg-[repeating-linear-gradient(to_left,#d9cab4_0px,#d9cab4_1px,#f4ebdc_2px)] opacity-85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 bottom-3 left-1.5 w-2 rounded-l bg-[repeating-linear-gradient(to_right,#d9cab4_0px,#d9cab4_1px,#f4ebdc_2px)] opacity-85"
            />

            {/* Two-page spread inner stage */}
            <div
              className="relative grid grid-cols-2 w-full h-full rounded-lg shadow-inner bg-[#EFE2D1]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Right Page Slot (First page starts on RIGHT in Arabic RTL) */}
              <div
                onClick={(e) => {
                  if ((e.target as HTMLElement | null)?.closest("a")) return;
                  if (hasPrev && !window.getSelection()?.toString()) turnPrev();
                }}
                className={`relative w-full h-full overflow-hidden rounded-r-lg border-l border-[#282421]/15 ${
                  hasPrev ? "cursor-pointer" : ""
                }`}
              >
                <PageSurface
                  page={baseRightPage}
                  articleTitle={article.title}
                  totalPages={totalPages}
                  side="right"
                  fontSizePx={fontSizePx}
                  isSpread
                  onFootnoteJump={jumpToFootnotePage}
                />
                {hasPrev && !flipState && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 bg-gradient-to-tl from-[#EFE2D1] via-[#FAF6EF]/80 to-transparent opacity-60 hover:opacity-100 transition-opacity"
                  />
                )}
              </div>

              {/* Left Page Slot (Second page flows LEFT) */}
              <div
                onClick={(e) => {
                  if ((e.target as HTMLElement | null)?.closest("a")) return;
                  if (hasNext && !window.getSelection()?.toString()) turnNext();
                }}
                className={`relative w-full h-full overflow-hidden rounded-l-lg border-r border-[#282421]/10 ${
                  hasNext ? "cursor-pointer" : ""
                }`}
              >
                <PageSurface
                  page={baseLeftPage}
                  articleTitle={article.title}
                  totalPages={totalPages}
                  side="left"
                  fontSizePx={fontSizePx}
                  isSpread
                  onFootnoteJump={jumpToFootnotePage}
                />
                {hasNext && !flipState && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 w-8 h-8 bg-[linear-gradient(45deg,transparent_50%,rgba(213,190,148,0.55)_52%,rgba(255,253,249,0.95)_100%)] shadow-[-2px_-2px_5px_rgba(40,36,33,0.12)] opacity-75 transition-opacity"
                  />
                )}
              </div>

              {/* Central Book Binding Spine Seam */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-6 z-20 bg-gradient-to-r from-transparent via-[#282421]/20 to-transparent"
              >
                <div className="mx-auto w-[1px] h-full bg-[#282421]/25" />
              </div>

              {/* 3D Animated Right-to-Left Turning Leaf (RTL Spread Physics) */}
              {flipState && (
                <div
                  key={`${flipState.dir}-${flipState.fromIndex}-${flipState.toIndex}`}
                  onAnimationEnd={(e) => {
                    if (e.target === e.currentTarget) {
                      completeFlip(flipState.toIndex);
                    }
                  }}
                  className={`pointer-events-none absolute top-0 bottom-0 right-0 w-1/2 z-30 ${
                    flipState.dir === "next"
                      ? "book-leaf-spread-next"
                      : "book-leaf-spread-prev"
                  }`}
                  style={{
                    transformOrigin: "left center",
                    transformStyle: "preserve-3d",
                  }}
                >
                  {/* Front face (Right page facing reader at 0deg) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-r-lg shadow-[-10px_0_28px_rgba(0,0,0,0.22)]"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <PageSurface
                      page={flipFrontPage}
                      articleTitle={article.title}
                      totalPages={totalPages}
                      side="right"
                      fontSizePx={fontSizePx}
                      isSpread
                    />
                  </div>

                  {/* Back face (Left page revealed at -180deg) */}
                  <div
                    className="absolute inset-0 overflow-hidden rounded-l-lg shadow-[10px_0_28px_rgba(0,0,0,0.22)]"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <PageSurface
                      page={flipBackPage}
                      articleTitle={article.title}
                      totalPages={totalPages}
                      side="left"
                      fontSizePx={fontSizePx}
                      isSpread
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tablet Portrait / Mobile Single-Page RTL Book Sheet */
          <div
            className="relative rounded-xl p-1.5 sm:p-2 bg-[#541920] border border-[#B89554]/45 shadow-[0_20px_50px_rgba(0,0,0,0.58)]"
            style={{
              width: `${metrics.leafWidth + 14}px`,
              height: `${metrics.leafHeight + 14}px`,
              transformStyle: "preserve-3d",
            }}
          >
            {/* Right binding spine cue & left outer edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 bottom-2.5 right-0.5 w-1.5 rounded-r bg-gradient-to-l from-[#3E1117] to-[#76232C]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 bottom-2.5 left-1 w-1 rounded-l bg-[repeating-linear-gradient(to_right,#d9cab4_0px,#d9cab4_1px,#f4ebdc_2px)] opacity-85"
            />

            <div
              className="relative w-full h-full rounded-lg bg-[#FAF6EF]"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* Underlying resting page */}
              <div className="relative w-full h-full overflow-hidden rounded-lg">
                <PageSurface
                  page={
                    flipState
                      ? flipState.dir === "next"
                        ? pages[flipState.toIndex] ?? null
                        : pages[flipState.fromIndex] ?? null
                      : pages[activeIndex] ?? null
                  }
                  articleTitle={article.title}
                  totalPages={totalPages}
                  side="single"
                  fontSizePx={fontSizePx}
                  isSpread={false}
                  onFootnoteJump={jumpToFootnotePage}
                />
              </div>

              {/* Quick edge tap zones on mobile/tablet when idle */}
              {!flipState && hasPrev && (
                <button
                  type="button"
                  aria-label="الصفحة السابقة"
                  onClick={turnPrev}
                  className="absolute inset-y-10 right-0 w-10 z-20 flex items-center justify-center opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  <span className="w-7 h-7 rounded-full bg-[#282421]/10 text-[#282421] flex items-center justify-center">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              )}
              {!flipState && hasNext && (
                <button
                  type="button"
                  aria-label="الصفحة التالية"
                  onClick={turnNext}
                  className="absolute inset-y-10 left-0 w-10 z-20 flex items-center justify-center opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  <span className="w-7 h-7 rounded-full bg-[#282421]/10 text-[#282421] flex items-center justify-center">
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </span>
                </button>
              )}

              {/* Turning leaf overlay in single-page mode (curls Right -> Left) */}
              {flipState && (
                <div
                  key={`single-${flipState.dir}-${flipState.fromIndex}-${flipState.toIndex}`}
                  onAnimationEnd={(e) => {
                    if (e.target === e.currentTarget) {
                      completeFlip(flipState.toIndex);
                    }
                  }}
                  className={`pointer-events-none absolute inset-0 overflow-hidden rounded-lg z-30 shadow-[-12px_0_30px_rgba(0,0,0,0.3)] ${
                    flipState.dir === "next"
                      ? "book-leaf-single-next"
                      : "book-leaf-single-prev"
                  }`}
                  style={{
                    transformOrigin: "left center",
                    backfaceVisibility: "hidden",
                  }}
                >
                  <PageSurface
                    page={
                      flipState.dir === "next"
                        ? pages[flipState.fromIndex] ?? null
                        : pages[flipState.toIndex] ?? null
                    }
                    articleTitle={article.title}
                    totalPages={totalPages}
                    side="single"
                    fontSizePx={fontSizePx}
                    isSpread={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom RTL Reader Control Bar */}
      <footer className="relative z-20 border-t border-[#FAF6EF]/10 bg-[#1B1614]/92 px-3 sm:px-6 py-2.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Right in RTL: Previous Page (ArrowRight reverses RTL progress) */}
          <button
            type="button"
            onClick={turnPrev}
            disabled={!hasPrev || Boolean(flipState)}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 sm:px-4 rounded-full border border-[#FAF6EF]/20 bg-[#2B2420] text-xs font-bold text-[#FAF6EF] hover:border-[#B89554] hover:bg-[#76232C] disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <ArrowRight className="w-4 h-4" />
            <span>السابقة</span>
          </button>

          {/* Center Page Counter & Progress */}
          <div className="flex-1 max-w-xs flex flex-col items-center gap-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#EFE2D1]">
              <BookOpen className="w-3.5 h-3.5 text-[#B89554] shrink-0" />
              <span className="truncate">{pageRangeLabel}</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#FAF6EF]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-[#76232C] to-[#B89554] transition-[width] duration-300 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Left in RTL: Next Page (ArrowLeft advances RTL progress Right -> Left) */}
          <button
            type="button"
            onClick={turnNext}
            disabled={!hasNext || Boolean(flipState)}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 sm:px-4 rounded-full border border-[#B89554]/50 bg-[#76232C] text-xs font-bold text-[#FAF6EF] hover:bg-[#5C1820] disabled:opacity-35 disabled:pointer-events-none inline-flex items-center gap-1.5 transition-colors shrink-0"
          >
            <span>التالية</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(readerContent, document.body);
}
