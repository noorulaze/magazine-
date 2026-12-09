import React from "react";

export function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8EBDD] px-4 sm:px-6 py-8">
      <div className="max-w-[1180px] mx-auto space-y-6 animate-pulse">
        <div className="h-14 rounded-[14px] border border-[#D9C9B5] bg-[#FBF3EA]" />
        <div className="h-80 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-64 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
