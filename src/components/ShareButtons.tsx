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
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleNativeShare}
        className="w-full min-h-[44px] lg:min-h-[40px] inline-flex items-center justify-center gap-2 px-4 rounded-lg border border-[#E3D8C9] bg-[#FAF6EF] text-xs font-bold text-[#282421] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>مشاركة المادة</span>
      </button>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[44px] lg:min-h-[36px] px-2 rounded-md border border-[#E3D8C9] bg-[#FAF6EF] text-[11px] font-medium text-[#77716A] hover:border-[#76232C] hover:text-[#76232C] flex items-center justify-center gap-1 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? "نُسخ" : "الرابط"}</span>
        </button>

        <button
          type="button"
          onClick={shareToWhatsApp}
          className="min-h-[44px] lg:min-h-[36px] px-2 rounded-md border border-[#E3D8C9] bg-[#FAF6EF] text-[11px] font-medium text-[#77716A] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
        >
          واتساب
        </button>

        <button
          type="button"
          onClick={shareToX}
          className="min-h-[44px] lg:min-h-[36px] px-2 rounded-md border border-[#E3D8C9] bg-[#FAF6EF] text-[11px] font-medium text-[#77716A] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
        >
          إكس
        </button>
      </div>
    </div>
  );
}
