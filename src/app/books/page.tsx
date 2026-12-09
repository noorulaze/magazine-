import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { BookCard } from "@/components/BookCard";
import { PageSkeleton } from "@/components/PageSkeleton";
import { getBooks, getScholarProfile } from "@/lib/queries";

export const metadata: Metadata = {
  title: "الكتب والمؤلفات",
  description: "مؤلفات الأستاذ وإصداراته المطبوعة والمحققة في أرشيف الإرشاد.",
};

async function BooksContent() {
  await connection();
  const profile = await getScholarProfile();
  const books = await getBooks({ limit: 50 });

  return (
    <PublicShell profile={profile}>
      <div className="space-y-8 animate-editorial">
        <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-10 text-center space-y-3">
          <span className="inline-block px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#B51F28]">
            المكتبة والمؤلفات
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24211E] font-reading">
            الكتب والإصدارات
          </h1>
          <p className="text-sm sm:text-base text-[#6A5F55] max-w-2xl mx-auto leading-relaxed">
            فهرس المؤلفات والدراسات المنشورة مع بطاقات التعريف وفهارس الأبواب والمقالات المرتبطة بكل كتاب.
          </p>
        </section>

        {books.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-12 text-center space-y-3">
            <p className="text-base font-bold text-[#24211E]">
              لا توجد كتب منشورة حالياً
            </p>
            <p className="text-sm text-[#6A5F55]">
              يمكن إضافة الكتب والمؤلفات وبيانات النشر من لوحة الإدارة.
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold"
            >
              <span>الانتقال إلى لوحة الإدارة</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}

export default function BooksPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BooksContent />
    </Suspense>
  );
}
