import React from "react";
import type { Book } from "@/lib/types";

const BINDING_THEMES = [
  {
    bg: "from-[#244C3B] via-[#1C3D2F] to-[#132B21]",
    text: "text-[#FAF6EF]",
    sub: "text-[#D5BE94]",
    border: "border-[#B89554]/60",
  },
  {
    bg: "from-[#76232C] via-[#5E1A22] to-[#461118]",
    text: "text-[#FAF6EF]",
    sub: "text-[#D5BE94]",
    border: "border-[#B89554]/60",
  },
  {
    bg: "from-[#244C3B] via-[#204233] to-[#173226]",
    text: "text-[#FAF6EF]",
    sub: "text-[#D5BE94]",
    border: "border-[#B89554]/60",
  },
  {
    bg: "from-[#EFE2D1] via-[#E5D2BA] to-[#D6BF9E]",
    text: "text-[#282421]",
    sub: "text-[#76232C]",
    border: "border-[#76523B]/45",
  },
];

export function BookVolume({
  book,
  index = 0,
  size = "md",
}: {
  book: Book;
  index?: number;
  size?: "md" | "lg";
}) {
  const theme = BINDING_THEMES[index % BINDING_THEMES.length];

  return (
    <div className="book-stage">
      <div
        className={`book-volume relative rounded-r-sm rounded-l-lg overflow-hidden aspect-[3/4] bg-gradient-to-br ${theme.bg} p-3 sm:p-3.5 flex flex-col justify-between border border-[#282421]/15`}
      >
        {/* Realistic book spine crease & highlight (Right side in RTL) */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 w-3.5 bg-gradient-to-l from-black/25 via-white/10 to-transparent pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-3.5 w-px bg-black/20 pointer-events-none"
        />

        {/* Gilded inner ornamental frame */}
        <div
          className={`relative h-full w-full border ${theme.border} rounded-sm p-2.5 sm:p-3 flex flex-col justify-between gap-2 mr-1`}
        >
          <div className="text-center space-y-1">
            <span
              className={`block text-[10px] font-bold tracking-wider ${theme.sub}`}
            >
              ✦ الإرشاد ✦
            </span>
            <h4
              className={`font-reading font-bold leading-snug line-clamp-2 ${theme.text} ${
                size === "lg" ? "text-base sm:text-lg" : "text-xs sm:text-sm"
              }`}
            >
              {book.title}
            </h4>
          </div>

          {/* Framed archival illustration window */}
          <div className="relative flex-1 overflow-hidden rounded-sm border border-[#B89554]/50 bg-[#FAF6EF]">
            <img
              src={book.coverImage}
              alt={book.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </div>

          <div className="text-center pt-0.5">
            <span className={`text-[10px] font-medium ${theme.sub}`}>
              {book.publicationYear}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
