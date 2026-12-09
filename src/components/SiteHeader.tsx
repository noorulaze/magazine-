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
  const [activeCategory, setActiveCategory] = useState<string>("articles");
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

  const previewItems = useMemo(() => {
    if (activeCategory === "books") return [];
    return MOCK_PUBLICATIONS.filter((p) => p.category === activeCategory).slice(
      0,
      4
    );
  }, [activeCategory]);

  const previewBooks = useMemo(() => {
    if (activeCategory !== "books") return [];
    return MOCK_BOOKS.slice(0, 4);
  }, [activeCategory]);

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

  const navLinks = [
    { href: "/", label: "الرئيسية" },
    { href: "/archive", label: "الأرشيف" },
    { href: "/articles", label: "المقالات" },
    { href: "/books", label: "الكتب" },
    { href: "/research", label: "البحوث" },
    { href: "/poetry", label: "الشعر" },
  ];

  const getCategoryTargetHref = (slug: string) => {
    if (slug === "books") return "/books";
    if (slug === "research") return "/research";
    if (slug === "poetry") return "/poetry";
    if (slug === "articles") return "/articles";
    return `/archive?category=${slug}`;
  };

  return (
    <header className="sticky top-3 z-50 w-full px-3 sm:px-6 pt-1">
      <div className="max-w-[1180px] mx-auto relative">
        <nav
          aria-label="التنقل الرئيسي"
          className="h-14 rounded-[14px] border border-[#D9C9B5] bg-[#F8EBDD]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between shadow-[0_2px_14px_rgba(36,33,30,0.05)]"
        >
          {/* Start side (Right in RTL): Drawer Toggle + Desktop Nav Links */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                menuOpen
                  ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                  : "border-[#D9C9B5] text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28]"
              }`}
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <div className="hidden lg:flex items-center gap-4 text-sm font-medium">
              {navLinks.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`transition-colors whitespace-nowrap ${
                      active
                        ? "text-[#B51F28] font-bold"
                        : "text-[#24211E] hover:text-[#B51F28]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Center: Brand Wordmark */}
          <Link
            href="/"
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen(false);
            }}
            className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#B51F28] hover:opacity-90 transition-opacity font-reading"
          >
            الإرشاد
          </Link>

          {/* End side (Left in RTL): About + Search */}
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/about"
              className={`hidden lg:inline-block text-sm font-medium transition-colors whitespace-nowrap ${
                pathname.startsWith("/about")
                  ? "text-[#B51F28] font-bold"
                  : "text-[#24211E] hover:text-[#B51F28]"
              }`}
            >
              من نحن
            </Link>

            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setMenuOpen(false);
              }}
              aria-label="بحث في الأرشيف"
              aria-expanded={searchOpen}
              className={`h-9 px-3 sm:px-3.5 rounded-full border flex items-center gap-2 text-xs sm:text-sm font-medium transition-colors ${
                searchOpen
                  ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                  : "border-[#D9C9B5] bg-[#FBF3EA] text-[#24211E] hover:border-[#B51F28] hover:text-[#B51F28]"
              }`}
            >
              <span className="hidden sm:inline">بحث</span>
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center ${
                  searchOpen
                    ? "bg-[#F8EBDD] text-[#B51F28]"
                    : "bg-[#B51F28] text-[#F8EBDD]"
                }`}
              >
                <Search className="w-3 h-3" />
              </span>
            </button>
          </div>
        </nav>

        {/* TURUQ-Style Mega-Menu Drawer */}
        {menuOpen && (
          <div className="mt-2 rounded-2xl border border-[#D9C9B5] bg-[#F8EBDD] shadow-[0_18px_40px_rgba(36,33,30,0.12)] p-5 sm:p-7 animate-editorial">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 lg:border-l lg:border-[#D9C9B5] lg:pl-6 flex flex-col justify-between gap-5">
                <div>
                  <p className="text-xs text-[#6A5F55] mb-3 font-medium">
                    أقسام الأرشيف
                  </p>
                  <ul className="space-y-2.5">
                    {CATEGORIES.map((cat) => {
                      const isActive = activeCategory === cat.slug;
                      return (
                        <li key={cat.slug}>
                          <button
                            type="button"
                            onClick={() => setActiveCategory(cat.slug)}
                            onMouseEnter={() => setActiveCategory(cat.slug)}
                            className={`w-full text-right text-lg sm:text-xl font-bold transition-colors flex items-center justify-between ${
                              isActive
                                ? "text-[#B51F28]"
                                : "text-[#24211E] hover:text-[#B51F28]"
                            }`}
                          >
                            <span>{cat.label}</span>
                            <ArrowLeft
                              className={`w-4 h-4 transition-opacity ${
                                isActive ? "opacity-100" : "opacity-0"
                              }`}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Mobile & Tablet Nav Links */}
                <div className="pt-4 border-t border-[#D9C9B5] flex flex-wrap gap-2 lg:hidden">
                  {[...navLinks, { href: "/about", label: "من نحن" }].map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMenuOpen(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-medium text-[#24211E]"
                    >
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#D9C9B5]">
                  <span className="text-sm text-[#6A5F55]">
                    مختارات من قسم:{" "}
                    <strong className="text-[#24211E]">
                      {getCategoryLabel(activeCategory)}
                    </strong>
                  </span>
                  <Link
                    href={getCategoryTargetHref(activeCategory)}
                    onClick={() => setMenuOpen(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B51F28] hover:underline"
                  >
                    <span>الانتقال إلى القسم</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {activeCategory === "books" ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {previewBooks.map((book) => (
                      <Link
                        key={book.id}
                        href={`/books/${book.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="group flex gap-3.5 p-3 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] transition-colors"
                      >
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-16 h-20 rounded-lg object-cover shrink-0 border border-[#D9C9B5]/60"
                        />
                        <div className="min-w-0 flex flex-col justify-between">
                          <div>
                            <span className="inline-block text-[10px] px-2 py-0.5 rounded border border-[#D9C9B5] text-[#6A5F55] mb-1">
                              كتاب
                            </span>
                            <h4 className="text-sm font-bold text-[#B51F28] line-clamp-2 group-hover:underline leading-snug">
                              {book.title}
                            </h4>
                          </div>
                          <span className="text-[11px] text-[#6A5F55]">
                            {book.publicationYear}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {previewItems.map((item) => (
                      <Link
                        key={item.id}
                        href={`/articles/${item.slug}`}
                        onClick={() => setMenuOpen(false)}
                        className="group flex gap-3.5 p-3 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] transition-colors"
                      >
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          className="w-20 h-20 rounded-lg object-cover shrink-0 border border-[#D9C9B5]/60"
                        />
                        <div className="min-w-0 flex flex-col justify-between">
                          <div>
                            <span className="inline-block text-[10px] px-2 py-0.5 rounded border border-[#D9C9B5] text-[#6A5F55] mb-1">
                              {getCategoryLabel(item.category)}
                            </span>
                            <h4 className="text-sm font-bold text-[#B51F28] line-clamp-2 group-hover:underline leading-snug">
                              {item.title}
                            </h4>
                          </div>
                          <span className="text-[11px] text-[#6A5F55]">
                            {formatArabicDate(item.publishedAt)}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Instant Frontend Live Search Modal */}
        {searchOpen && (
          <div className="mt-2 rounded-2xl border border-[#D9C9B5] bg-[#F8EBDD] shadow-[0_18px_40px_rgba(36,33,30,0.12)] p-5 sm:p-6 animate-editorial">
            <div className="flex items-center gap-3 border border-[#D9C9B5] bg-[#FBF3EA] rounded-xl px-4 py-2.5 focus-within:border-[#B51F28]">
              <Search className="w-4 h-4 text-[#B51F28] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في المقالات، البحوث، الشعر، والكتب..."
                className="w-full bg-transparent text-sm sm:text-base text-[#24211E] placeholder:text-[#8E8174] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-xs text-[#6A5F55] hover:text-[#B51F28]"
                >
                  مسح
                </button>
              )}
            </div>

            <div className="mt-4">
              {!searchQuery.trim() ? (
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6A5F55]">
                  <span>تصفح سريع:</span>
                  {CATEGORIES.map((c) => (
                    <Link
                      key={c.slug}
                      href={getCategoryTargetHref(c.slug)}
                      onClick={() => setSearchOpen(false)}
                      className="px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : searchResults.publications.length === 0 &&
                searchResults.books.length === 0 ? (
                <p className="text-sm text-[#6A5F55] py-4 text-center">
                  لم يُعثر على نتائج مطابقة لعبارة البحث.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pl-1">
                  {searchResults.publications.map((pub) => (
                    <Link
                      key={`pub-${pub.id}`}
                      href={`/articles/${pub.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] transition-colors"
                    >
                      <FileText className="w-4 h-4 text-[#B51F28] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#6A5F55]">
                          {getCategoryLabel(pub.category)} •{" "}
                          {formatArabicDate(pub.publishedAt)}
                        </span>
                        <h4 className="text-sm font-bold text-[#24211E] line-clamp-1">
                          {pub.title}
                        </h4>
                        <p className="text-xs text-[#6A5F55] line-clamp-1 mt-0.5">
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
                      className="flex items-start gap-3 p-3 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] transition-colors"
                    >
                      <BookOpen className="w-4 h-4 text-[#B51F28] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-[#6A5F55]">
                          كتاب • {book.publicationYear}
                        </span>
                        <h4 className="text-sm font-bold text-[#24211E] line-clamp-1">
                          {book.title}
                        </h4>
                        <p className="text-xs text-[#6A5F55] line-clamp-1 mt-0.5">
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
