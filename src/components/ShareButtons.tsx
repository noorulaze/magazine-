"use client";

import React, { useState } from "react";
import { Share2, Check, Copy } from "lucide-react";

export function ShareButtons({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const getUrl = () => (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleNativeShare = async () => {
    const url = getUrl();
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopy();
  };

  const shareToWhatsApp = () => {
    const url = encodeURIComponent(getUrl());
    const text = encodeURIComponent(title);
    window.open(`https://wa.me/?text=${text}%20${url}`, "_blank", "noopener,noreferrer");
  };

  const shareToX = () => {
    const url = encodeURIComponent(getUrl());
    const text = encodeURIComponent(title);
    window.open(
      `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={handleNativeShare}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>مشاركة المادة</span>
      </button>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#F8EBDD] text-[11px] font-medium text-[#6A5F55] hover:border-[#B51F28] hover:text-[#B51F28] flex items-center justify-center gap-1 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "نُسخ" : "الرابط"}</span>
        </button>

        <button
          type="button"
          onClick={shareToWhatsApp}
          className="px-2 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#F8EBDD] text-[11px] font-medium text-[#6A5F55] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
        >
          واتساب
        </button>

        <button
          type="button"
          onClick={shareToX}
          className="px-2 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#F8EBDD] text-[11px] font-medium text-[#6A5F55] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
        >
          إكس
        </button>
      </div>
    </div>
  );
}
