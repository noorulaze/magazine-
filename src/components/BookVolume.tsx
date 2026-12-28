import React from "react";
import { EditorialImage } from "@/components/EditorialImage";
import type { Book } from "@/lib/types";

const BINDING_THEMES = [
  {
    bg: "from-[#244C3B] via-[#1C3D2F] to-[#132B21]",
    text: "text-[#FAF6EF]",
    sub: "text-[#DFC79A]",
    border: "border-[#B89554]/65",
    rib: "bg-[#B89554]/55",
  },
  {
    bg: "from-[#76232C] via-[#5E1A22] to-[#420F16]",
    text: "text-[#FAF6EF]",
    sub: "text-[#DFC79A]",
    border: "border-[#B89554]/65",
    rib: "bg-[#B89554]/55",
  },
  {
    bg: "from-[#F2E5D3] via-[#E7D4BA] to-[#D6BC99]",
    text: "text-[#282421]",
    sub: "text-[#76232C]",
    border: "border-[#76523B]/45",
    rib: "bg-[#76523B]/35",
  },
  {
    bg: "from-[#76523B] via-[#5E3E2B] to-[#432B1D]",
    text: "text-[#FAF6EF]",
    sub: "text-[#DFC79A]",
    border: "border-[#B89554]/65",
    rib: "bg-[#B89554]/55",
  },
];

export function BookVolume({
  book,
  index = 0,
  size = "md",
  showYear = true,
  priority = false,
}: {
  book: Book;
  index?: number;
  size?: "md" | "lg";
  showYear?: boolean;
  priority?: boolean;
}) {
  const theme = BINDING_THEMES[index % BINDING_THEMES.length];

  return (
    <div className="book-stage">
      <div
        className={`book-volume relative rounded-r-sm rounded-l-lg overflow-hidden aspect-[3/4] bg-gradient-to-br ${theme.bg} p-1.5 sm:p-3.5 flex flex-col justify-between border border-[#282421]/20`}
      >
        {/* Fore-edge cream pages thickness (Left side in RTL) */}
        <div
          aria-hidden="true"
          className="book-pages-edge absolute inset-y-[3px] left-0 w-[5px] border-r border-[#282421]/15 pointer-events-none"
        />

        {/* Realistic raised leather spine crease & bands (Right side in RTL) */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-2.5 sm:w-4 bg-gradient-to-l from-black/30 via-white/10 to-transparent pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-2.5 sm:right-4 w-px bg-black/25 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-5 right-0.5 w-2 sm:w-3 flex flex-col justify-between pointer-events-none"
        >
          {[0, 1, 2, 3].map((band) => (
            <span key={band} className={`block h-[2px] w-full rounded-full ${theme.rib}`} />
          ))}
        </div>

        {/* Specular folio shimmer on hover */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/15 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
        />

        {/* Gilded inner ornamental frame */}
        <div
          className={`relative h-full w-full border ${theme.border} rounded-sm p-1.5 sm:p-3 flex flex-col justify-between gap-1 sm:gap-2 mr-1 ml-0.5 sm:mr-1.5 sm:ml-1`}
        >
          {/* Corner accent dots */}
          <span aria-hidden="true" className={`absolute top-1 right-1 w-1 h-1 rounded-full ${theme.rib}`} />
          <span aria-hidden="true" className={`absolute top-1 left-1 w-1 h-1 rounded-full ${theme.rib}`} />
          <span aria-hidden="true" className={`absolute bottom-1 right-1 w-1 h-1 rounded-full ${theme.rib}`} />
          <span aria-hidden="true" className={`absolute bottom-1 left-1 w-1 h-1 rounded-full ${theme.rib}`} />

          <div className="text-center space-y-0.5 sm:space-y-1 pt-0.5">
            <span
              className={`block text-[7.5px] leading-none sm:leading-normal sm:text-[10px] font-bold tracking-wider ${theme.sub}`}
            >
              ✦ مكتبة مجلة مليبار الرقمية ✦
            </span>
            <h4
              className={`font-reading font-extrabold line-clamp-2 ${theme.text} ${
                size === "lg"
                  ? "text-base leading-snug sm:text-xl"
                  : "text-[10.5px] leading-[1.25] sm:text-sm sm:leading-snug"
              }`}
            >
              {book.title}
            </h4>
          </div>

          {/* Framed archival illustration window */}
          <div className="relative flex-1 min-h-0 overflow-hidden rounded-sm border border-[#B89554]/55 bg-[#FAF6EF] shadow-inner flex items-center justify-center">
            {book.coverImage.trim() ? (
              <EditorialImage
                src={book.coverImage}
                alt={book.title}
                mode="contain"
                priority={priority}
                className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-105"
              />
            ) : (
              <span className="font-reading text-xs sm:text-sm font-bold text-[#76232C]/65 px-2 text-center">
                {book.author || "مجلة مليبار الرقمية"}
              </span>
            )}
          </div>

          {showYear && (
            <div className="text-center pt-0 sm:pt-0.5 flex items-center justify-center gap-1.5">
              <span className={`w-2.5 sm:w-3 h-px ${theme.rib}`} aria-hidden="true" />
              <span className={`text-[8.5px] leading-none sm:leading-normal sm:text-[10px] font-bold ${theme.sub}`}>
                {book.publicationYear}
              </span>
              <span className={`w-2.5 sm:w-3 h-px ${theme.rib}`} aria-hidden="true" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
