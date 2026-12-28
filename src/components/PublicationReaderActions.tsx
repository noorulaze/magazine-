"use client";

import React, { useState } from "react";
import { FileDown, Loader2 } from "lucide-react";
import type { Publication } from "@/lib/types";

export function PublicationReaderActions({
  article,
}: {
  article: Publication;
}) {
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    setPdfError(null);

    try {
      const res = await fetch(
        `/api/publications/${encodeURIComponent(article.slug)}/pdf`,
        {
          method: "GET",
          headers: { Accept: "application/pdf" },
        }
      );

      if (!res.ok) {
        let message = "تعذر إنشاء ملف PDF حاليًا، يرجى المحاولة مرة أخرى.";
        try {
          const data = await res.json();
          if (data?.error && typeof data.error === "string") {
            message = data.error;
          }
        } catch {
          // ignore non-JSON body
        }
        setPdfError(message);
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `malabar-${article.slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
    } catch {
      setPdfError("حدث خطأ أثناء الاتصال بالخادم لتجهيز ملف PDF.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-2.5 pt-1">
      <div
        role="group"
        aria-label="خيارات التحميل"
        className="flex flex-wrap items-center gap-3"
      >
        <button
          type="button"
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          aria-label="تحميل المادة بصيغة PDF"
          className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#244C3B]/45 bg-[#FFFDF9] text-[#244C3B] text-xs sm:text-sm font-bold hover:bg-[#244C3B] hover:text-[#FAF6EF] hover:border-[#244C3B] disabled:opacity-65 transition-colors duration-150 inline-flex items-center gap-2 shadow-xs"
        >
          {isDownloadingPdf ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{isDownloadingPdf ? "جاري تجهيز PDF..." : "تحميل PDF"}</span>
        </button>
      </div>

      {pdfError && (
        <p
          role="alert"
          className="text-xs font-medium text-[#76232C] bg-[#76232C]/8 border border-[#76232C]/25 rounded-lg px-3 py-2"
        >
          {pdfError}
        </p>
      )}
    </div>
  );
}
