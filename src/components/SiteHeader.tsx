"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X, ArrowLeft, BookOpen, FileText } from "lucide-react";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { formatArabicDate } from "@/lib/format";
import { MOCK_BOOKS, MOCK_PUBLICATIONS } from "@/lib/mock-data";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { publications: [], books: [] };
    return {
      publications: MOCK_PUBLICATIONS.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      ).slice(0, 8),
      books: MOCK_BOOKS.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.shortDescription.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q)
      ).slice(0, 4),
    };
  }, [searchQuery]);

  // Strictly 4 primary navigation destinations
  const navLinks = [
    { href: "/", label: "الرئيسية" },
    { href: "/archive", label: "الأرشيف" },
    { href: "/books", label: "المكتبة" },
    { href: "/about", label: "عن الإرشاد" },
  ];

  const getCategoryTargetHref = (slug: string) =>
    slug === "books" ? "/books" : `/archive?category=${slug}`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E3D8C9] bg-[#FAF6EF]/95 backdrop-blur-md">
      <div className="max-w-[1140px] mx-auto px-4 sm:px-6 relative">
        <nav
          aria-label="التنقل الرئيسي"
          className="h-16 flex items-center justify-between gap-4"
        >
          {/* Start side (Right in RTL): Brand + Mobile Menu Button */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              className="md:hidden w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#282421] hover:bg-[#F1E7D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] transition-colors"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(false);
              }}
              className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#76232C] hover:opacity-85 transition-opacity font-reading"
            >
              الإرشاد
            </Link>
          </div>

          {/* Center: 4 Primary Navigation Links (Desktop) */}
          <div className="hidden md:flex items-center gap-7 text-sm">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`py-2 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] rounded ${
                    active
                      ? "text-[#76232C] font-bold border-b-2 border-[#76232C]"
                      : "text-[#282421] font-medium hover:text-[#76232C]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          {/* End side (Left in RTL): Accessible Search Button */}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              setMenuOpen(false);
            }}
            aria-label="بحث في الأرشيف والمكتبة"
            aria-expanded={searchOpen}
            className={`min-h-[40px] px-3.5 rounded-lg border flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] ${
              searchOpen
                ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
                : "border-[#E3D8C9] bg-[#F1E7D9]/60 text-[#282421] hover:border-[#76232C] hover:text-[#76232C]"
            }`}
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>بحث</span>
          </button>
        </nav>

        {/* Compact Mobile Navigation Drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-[#E3D8C9] py-4 space-y-4 animate-editorial">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((l) => {
                const active =
                  l.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(l.href);
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setMenuOpen(false)}
                    className={`min-h-[44px] px-4 rounded-lg border flex items-center justify-between text-sm font-bold transition-colors ${
                      active
                        ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
                        : "bg-[#F1E7D9]/55 border-[#E3D8C9] text-[#282421]"
                    }`}
                  >
                    <span>{l.label}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#E3D8C9]">
              <p className="text-xs text-[#77716A] mb-2 font-medium">
                تصفح أقسام الأرشيف:
              </p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={getCategoryTargetHref(cat.slug)}
                    onClick={() => setMenuOpen(false)}
                    className="px-3 py-1.5 rounded-md border border-[#E3D8C9] bg-[#FAF6EF] text-xs font-medium text-[#282421] hover:border-[#76232C]"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Accessible Search Panel */}
        {searchOpen && (
          <div className="border-t border-[#E3D8C9] py-4 sm:py-5 animate-editorial">
            <div className="flex items-center gap-3 border border-[#E3D8C9] bg-[#FFFFFF] rounded-lg px-4 py-2.5 focus-within:border-[#76232C] focus-within:ring-1 focus-within:ring-[#76232C]">
              <Search className="w-4 h-4 text-[#76232C] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في العناوين، الملخصات، الكلمات المفتاحية، أو الكتب..."
                className="w-full bg-transparent text-sm sm:text-base text-[#282421] placeholder:text-[#77716A] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs font-medium text-[#77716A] hover:text-[#76232C] px-2 py-1"
                >
                  مسح
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="إغلاق البحث"
                className="text-[#77716A] hover:text-[#282421] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5">
              {!searchQuery.trim() ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#77716A]">
                  <span>تصفح حسب التصنيف:</span>
                  {CATEGORIES.map((c) => (
                    <Link
                      key={c.slug}
                      href={getCategoryTargetHref(c.slug)}
                      onClick={() => setSearchOpen(false)}
                      className="px-3 py-1.5 rounded-md border border-[#E3D8C9] bg-[#F1E7D9]/50 text-[#282421] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : searchResults.publications.length === 0 &&
                searchResults.books.length === 0 ? (
                <div className="py-5 text-center space-y-1.5">
                  <p className="text-sm font-bold text-[#282421]">
                    لم نعثر على نتائج مطابقة لعبارة «{searchQuery}»
                  </p>
                  <p className="text-xs text-[#77716A]">
                    جرّب كلمة أخرى أو انتقل إلى الأرشيف لتصفح جميع التصنيفات.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pl-1">
                  {searchResults.publications.map((pub) => (
                    <Link
                      key={`pub-${pub.id}`}
                      href={`/articles/${pub.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-lg border border-[#E3D8C9] bg-[#FFFFFF] hover:border-[#76232C] transition-colors"
                    >
                      <FileText className="w-4 h-4 text-[#76232C] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#77716A]">
                          {getCategoryLabel(pub.category)} •{" "}
                          {formatArabicDate(pub.publishedAt)}
                        </span>
                        <h4 className="text-sm font-bold text-[#282421] line-clamp-1">
                          {pub.title}
                        </h4>
                        <p className="text-xs text-[#77716A] line-clamp-1 mt-0.5">
                          {pub.excerpt}
                        </p>
                      </div>
                    </Link>
                  ))}
                  {searchResults.books.map((book) => (
                    <Link
                      key={`book-${book.id}`}
                      href={`/books/${book.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-lg border border-[#E3D8C9] bg-[#FFFFFF] hover:border-[#76232C] transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-[#76232C] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#77716A]">
                          المؤلفات • {book.publicationYear}
                        </span>
                        <h4 className="text-sm font-bold text-[#282421] line-clamp-1">
                          {book.title}
                        </h4>
                        <p className="text-xs text-[#77716A] line-clamp-1 mt-0.5">
                          {book.shortDescription}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
