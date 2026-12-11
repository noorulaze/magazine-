"use client";

import React, { useEffect, useRef, useState } from "react";

export function ScrollReveal({
  children,
  className = "",
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const revealNow = () => setVisible(true);

    if (
      typeof window !== "undefined" &&
      (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        window.innerWidth < 768)
    ) {
      const raf = requestAnimationFrame(revealNow);
      return () => cancelAnimationFrame(raf);
    }

    const checkPosition = () => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 1.15) {
        revealNow();
        return true;
      }
      return false;
    };

    if (checkPosition()) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          revealNow();
          observer.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "240px 0px" }
    );

    observer.observe(el);

    const onScrollOrHash = () => {
      if (checkPosition()) {
        observer.disconnect();
      }
    };
    window.addEventListener("scroll", onScrollOrHash, { passive: true });
    window.addEventListener("hashchange", revealNow);

    const safetyTimer = setTimeout(revealNow, 900);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScrollOrHash);
      window.removeEventListener("hashchange", revealNow);
      clearTimeout(safetyTimer);
    };
  }, []);

  const safeDelay = Math.min(delayMs, 30);

  return (
    <div
      ref={ref}
      style={safeDelay > 0 ? { transitionDelay: `${safeDelay}ms` } : undefined}
      className={`transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        visible
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-2 motion-reduce:opacity-100 motion-reduce:translate-y-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function EditorialDivider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-4 my-1">
      <span className="h-px flex-1 bg-gradient-to-l from-[#B89554]/60 to-transparent" />
      <div className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-[#76232C]">
        <span className="text-[#B89554] text-xs" aria-hidden="true">
          ✦
        </span>
        <span>{title}</span>
        <span className="text-[#B89554] text-xs" aria-hidden="true">
          ✦
        </span>
      </div>
      <span className="h-px flex-1 bg-gradient-to-r from-[#B89554]/60 to-transparent" />
    </div>
  );
}

export function BotanicalCorner({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 80"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M10 70 C24 48, 42 32, 68 12"
        stroke="#B89554"
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />
      <path
        d="M28 50 C20 40, 22 28, 34 26 C36 36, 34 44, 28 50 Z"
        fill="#B89554"
        fillOpacity="0.22"
        stroke="#B89554"
        strokeWidth="0.9"
        strokeOpacity="0.55"
      />
      <path
        d="M46 34 C56 36, 66 28, 62 18 C52 20, 48 26, 46 34 Z"
        fill="#244C3B"
        fillOpacity="0.16"
        stroke="#244C3B"
        strokeWidth="0.9"
        strokeOpacity="0.45"
      />
      <path
        d="M18 60 C10 56, 8 44, 18 42 C22 48, 22 54, 18 60 Z"
        fill="#B96848"
        fillOpacity="0.2"
        stroke="#B96848"
        strokeWidth="0.8"
        strokeOpacity="0.45"
      />
    </svg>
  );
}
