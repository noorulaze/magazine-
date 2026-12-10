import React from "react";

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#FAF6EF] px-4 sm:px-6 lg:px-10 xl:px-12 py-8">
      <div className="max-w-[1380px] 2xl:max-w-[1580px] mx-auto space-y-6 animate-pulse">
        <div className="h-14 border-b border-[#E3D8C9] bg-[#F1E7D9]/45 rounded-lg" />
        <div className="h-64 border border-[#E3D8C9] bg-[#F1E7D9]/45 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-56 border border-[#E3D8C9] bg-[#F1E7D9]/45 rounded-lg"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
