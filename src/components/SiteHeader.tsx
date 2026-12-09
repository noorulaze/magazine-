"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X, ArrowLeft, BookOpen, FileText } from "lucide-react";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { formatArabicDate } from "@/lib/format";
import type { Book, Publication } from "@/lib/types";

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>("articles");
  const [previewItems, setPreviewItems] = useState<Publication[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{
    publications: Publication[];
    books: Book[];
  }>({ publications: [], books: [] });
  const [searching, setSearching] = useState(false);

  const loadCategoryPreview = (cat: string) => {
    setActiveCategory(cat);
    setLoadingPreview(true);
    fetch(`/api/search?category=${encodeURIComponent(cat)}`)
      .then((r) => r.json())
      .then((data) => {
        setPreviewItems(data.publications || []);
        setLoadingPreview(false);
      })
      .catch(() => setLoadingPreview(false));
  };

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    const timer = setTimeout(() => {
      setSearching(true);
      fetch(`/api/search?q=${encodeURIComponent(trimmed)}`)
        .then((r) => r.json())
        .then((data) => {
          setSearchResults({
            publications: data.publications || [],
            books: data.books || [],
          });
          setSearching(false);
        })
        .catch(() => setSearching(false));
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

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

  const navLinks = [
    { href: "/", label: "الرئيسية" },
    { href: "/archive", label: "الأرشيف" },
    { href: "/books", label: "الكتب" },
    { href: "/research", label: "البحوث" },
  ];

  return (
    <header className="sticky top-3 z-50 w-full px-3 sm:px-6 pt-1">
      <div className="max-w-[1180px] mx-auto relative">
        {/* Floating TURUQ-style Pill Navbar */}
        <nav
          aria-label="التنقل الرئيسي"
          className="h-14 rounded-[14px] border border-[#D9C9B5] bg-[#F8EBDD]/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between shadow-[0_2px_14px_rgba(36,33,30,0.05)]"
        >
          {/* Start side (Right in RTL): Drawer Toggle + Main Nav Links */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => {
                const next = !menuOpen;
                setMenuOpen(next);
                setSearchOpen(false);
                if (next) loadCategoryPreview(activeCategory);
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

            <div className="hidden md:flex items-center gap-5 text-sm font-medium">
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
            className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#B51F28] hover:opacity-90 transition-opacity font-reading"
          >
            الإرشاد
          </Link>

          {/* End side (Left in RTL): About + Search Action */}
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/about"
              className={`hidden md:inline-block text-sm font-medium transition-colors whitespace-nowrap ${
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
              {/* Categories Sidebar */}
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
                            onClick={() => loadCategoryPreview(cat.slug)}
                            onMouseEnter={() => loadCategoryPreview(cat.slug)}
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

                {/* Mobile Primary Nav Links */}
                <div className="pt-4 border-t border-[#D9C9B5] flex flex-wrap gap-3 md:hidden">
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

              {/* Preview Cards Grid */}
              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-[#D9C9B5]">
                  <span className="text-sm text-[#6A5F55]">
                    مختارات من قسم:{" "}
                    <strong className="text-[#24211E]">
                      {getCategoryLabel(activeCategory)}
                    </strong>
                  </span>
                  <Link
                    href={
                      activeCategory === "books"
                        ? "/books"
                        : activeCategory === "research"
                          ? "/research"
                          : `/archive?category=${activeCategory}`
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B51F28] hover:underline"
                  >
                    <span>الانتقال إلى القسم</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {loadingPreview ? (
                  <div className="py-12 text-center text-sm text-[#6A5F55]">
                    جاري تحميل المختارات...
                  </div>
                ) : previewItems.length === 0 ? (
                  <div className="py-10 text-center rounded-xl border border-dashed border-[#D9C9B5] bg-[#FBF3EA] p-6">
                    <p className="text-sm text-[#6A5F55] mb-3">
                      تصفح الإصدارات والمنشورات الكاملة في هذا القسم
                    </p>
                    <Link
                      href={
                        activeCategory === "books"
                          ? "/books"
                          : `/archive?category=${activeCategory}`
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B51F28] text-[#F8EBDD] text-xs font-bold"
                    >
                      <span>عرض الكل</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {previewItems.slice(0, 4).map((item) => (
                      <Link
                        key={item.id}
                        href={`/articles/${item.slug}`}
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

        {/* Live Search Dropdown */}
        {searchOpen && (
          <div className="mt-2 rounded-2xl border border-[#D9C9B5] bg-[#F8EBDD] shadow-[0_18px_40px_rgba(36,33,30,0.12)] p-5 sm:p-6 animate-editorial">
            <div className="flex items-center gap-3 border border-[#D9C9B5] bg-[#FBF3EA] rounded-xl px-4 py-2.5 focus-within:border-[#B51F28]">
              <Search className="w-4 h-4 text-[#B51F28] shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (!val.trim()) {
                    setSearchResults({ publications: [], books: [] });
                  }
                }}
                placeholder="ابحث في المقالات، البحوث، الشعر، والكتب..."
                className="w-full bg-transparent text-sm sm:text-base text-[#24211E] placeholder:text-[#8E8174] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchResults({ publications: [], books: [] });
                  }}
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
                      href={
                        c.slug === "books"
                          ? "/books"
                          : `/archive?category=${c.slug}`
                      }
                      className="px-3 py-1 rounded-full border border-[#D9C9B5] bg-[#FBF3EA] hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : searching ? (
                <p className="text-sm text-[#6A5F55] py-4 text-center">
                  جاري البحث في الأرشيف...
                </p>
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
