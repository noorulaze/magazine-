"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { BookOpen, FileDown, Loader2 } from "lucide-react";
import type { Publication } from "@/lib/types";

const ArabicBookReader = dynamic(
  () => import("@/components/ArabicBookReader").then((m) => m.ArabicBookReader),
  {
    ssr: false,
    loading: () => (
      <div
        dir="rtl"
        role="status"
        className="fixed inset-0 z-50 bg-[#1F1A17]/95 flex flex-col items-center justify-center gap-3 text-[#FAF6EF]"
      >
        <Loader2 className="w-7 h-7 animate-spin text-[#B89554]" />
        <p className="font-reading text-base font-bold">
          جاري فتح الكتاب وتنسيق الصفحات...
        </p>
      </div>
    ),
  }
);

export function PublicationReaderActions({
  article,
  safeContentHtml,
}: {
  article: Publication;
  safeContentHtml: string;
}) {
  const [readerOpen, setReaderOpen] = useState(false);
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
    <>
      <div className="space-y-2.5 pt-1">
        <div
          role="group"
          aria-label="خيارات القراءة والتحميل"
          className="flex flex-wrap items-center gap-3"
        >
          <button
            type="button"
            onClick={() => setReaderOpen(true)}
            aria-label="فتح المادة في قارئ الكتب التفاعلي"
            className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs sm:text-sm font-bold hover:bg-[#5C1820] active:scale-[0.99] transition-[transform,background-color] duration-150 inline-flex items-center gap-2 shadow-xs"
          >
            <BookOpen className="w-4 h-4 text-[#EFE2D1]" aria-hidden="true" />
            <span>اقرأ ككتاب</span>
          </button>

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

      {readerOpen && (
        <ArabicBookReader
          article={article}
          safeContentHtml={safeContentHtml}
          onClose={() => setReaderOpen(false)}
        />
      )}
    </>
  );
}
