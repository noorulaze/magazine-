"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X, ArrowLeft, BookOpen, FileText, Mail } from "lucide-react";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { formatArabicDate } from "@/lib/format";
import type { Book, Publication } from "@/lib/types";

interface SearchResultsPayload {
  publications: Publication[];
  books: Book[];
}

const SEARCH_CACHE = new Map<string, SearchResultsPayload>();

const NAV_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/archive", label: "الأرشيف" },
  { href: "/books", label: "المكتبة" },
  { href: "/about", label: "عن مجلة مليبار الرقمية" },
] as const;

function isRouteActive(pathname: string, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function NavLinkItem({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      prefetch={true}
      className={`relative py-2 transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] rounded group ${
        active
          ? "text-[#76232C] font-bold"
          : "text-[#282421] font-medium hover:text-[#76232C]"
      }`}
    >
      <span>{label}</span>
      <span
        className={`absolute bottom-0 right-0 left-0 h-[2px] bg-[#76232C] origin-right transition-transform duration-150 ease-out ${
          active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
        }`}
      />
    </Link>
  );
}

function DesktopNavLinksActive() {
  const pathname = usePathname() || "";
  return (
    <>
      {NAV_LINKS.map((item) => (
        <NavLinkItem
          key={item.href}
          href={item.href}
          label={item.label}
          active={isRouteActive(pathname, item.href)}
        />
      ))}
    </>
  );
}

function MobileNavLinksView({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <>
      {NAV_LINKS.map((l) => {
        const active = isRouteActive(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            onClick={onNavigate}
            className={`min-h-[44px] px-3 sm:px-4 rounded-lg border flex items-center justify-between gap-1.5 text-xs sm:text-sm font-bold leading-snug transition-colors duration-150 ${
              active
                ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
                : "bg-[#EFE2D1]/60 border-[#E3D8C9] text-[#282421] hover:border-[#76232C]"
            }`}
          >
            <span>{l.label}</span>
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
          </Link>
        );
      })}
    </>
  );
}

function MobileNavLinksActive({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname() || "";
  return <MobileNavLinksView pathname={pathname} onNavigate={onNavigate} />;
}

function SubscribeHeaderPillView({
  active,
  onClick,
}: {
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Link
      href="/subscribe"
      onClick={onClick}
      aria-label="اشترك في النشرة البريدية"
      title="اشترك في النشرة البريدية"
      className={`hidden md:inline-flex items-center gap-1.5 min-h-[44px] lg:min-h-[40px] px-3.5 rounded-full border text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] ${
        active
          ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF] shadow-sm"
          : "border-[#D5BE94] bg-[#FFFDF9] text-[#76232C] hover:border-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF]"
      }`}
    >
      <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>اشترك</span>
    </Link>
  );
}

function SubscribeHeaderPillActive({ onClick }: { onClick: () => void }) {
  const pathname = usePathname() || "";
  return (
    <SubscribeHeaderPillView
      active={isRouteActive(pathname, "/subscribe")}
      onClick={onClick}
    />
  );
}

function MobileSubscribeLinkView({
  active,
  onNavigate,
}: {
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      href="/subscribe"
      onClick={onNavigate}
      aria-label="اشترك في النشرة البريدية"
      className={`min-h-[44px] px-4 rounded-lg border flex items-center justify-between text-sm font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] ${
        active
          ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
          : "bg-[#FFFDF9] border-[#D5BE94] text-[#76232C] hover:border-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF]"
      }`}
    >
      <span className="inline-flex items-center gap-2">
        <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>اشترك</span>
      </span>
      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
    </Link>
  );
}

function MobileSubscribeLinkActive({ onNavigate }: { onNavigate: () => void }) {
  const pathname = usePathname() || "";
  return (
    <MobileSubscribeLinkView
      active={isRouteActive(pathname, "/subscribe")}
      onNavigate={onNavigate}
    />
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [fetched, setFetched] = useState<{
    query: string;
    data: SearchResultsPayload;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedQuery = searchQuery.trim();
  const cacheKey = trimmedQuery.toLowerCase();
  const activeResults =
    trimmedQuery && fetched?.query === cacheKey ? fetched.data : null;
  const searching = Boolean(trimmedQuery) && activeResults === null;

  function handleSearchChange(val: string) {
    setSearchQuery(val);
    const key = val.trim().toLowerCase();
    if (key) {
      const hit = SEARCH_CACHE.get(key);
      if (hit) {
        setFetched({ query: key, data: hit });
      }
    }
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    }
    function onResize() {
      if (window.innerWidth >= 768) {
        setMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    const q = searchQuery.trim();
    const key = q.toLowerCase();
    if (!q || SEARCH_CACHE.has(key)) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data: SearchResultsPayload = await res.json();
          const normalized = {
            publications: data.publications || [],
            books: data.books || [],
          };
          SEARCH_CACHE.set(key, normalized);
          setFetched({ query: key, data: normalized });
        } else {
          setFetched({ query: key, data: { publications: [], books: [] } });
        }
      } catch {
        if (!controller.signal.aborted) {
          setFetched({ query: key, data: { publications: [], books: [] } });
        }
      }
    }, 80);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // 4 primary navigation destinations use NAV_LINKS module constant
  const getCategoryTargetHref = (slug: string) => `/archive?category=${slug}`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#E3D8C9] bg-[#FAF6EF]/[0.98] md:bg-[#FAF6EF]/95 md:backdrop-blur-md">
      <div className="h-[3px] w-full bg-gradient-to-l from-[#76232C] via-[#B89554] to-[#244C3B]" />
      <div className="max-w-[1380px] 2xl:max-w-[1580px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 relative">
        <nav
          aria-label="التنقل الرئيسي"
          className="h-16 lg:h-[70px] flex items-center justify-between gap-4"
        >
          {/* Start side (Right in RTL): Compact Logo + Mobile Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setSearchOpen(false);
              }}
              aria-label={menuOpen ? "إغلاق القائمة" : "فتح القائمة"}
              aria-expanded={menuOpen}
              className="md:hidden w-11 h-11 -mr-2 rounded-lg flex items-center justify-center text-[#282421] hover:bg-[#EFE2D1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] transition-colors duration-150"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/"
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen(false);
              }}
              className="group min-h-[44px] md:min-h-0 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] rounded"
            >
              <span
                aria-hidden="true"
                className="w-8 h-8 rounded-lg bg-[#76232C]/8 border border-[#D5BE94]/80 flex items-center justify-center text-[#76232C] group-hover:bg-[#76232C] group-hover:text-[#FAF6EF] group-hover:border-[#76232C] transition-colors duration-150"
              >
                <BookOpen className="w-4 h-4" />
              </span>
              <span className="text-base sm:text-lg lg:text-xl font-extrabold tracking-tight text-[#76232C] font-reading whitespace-nowrap">
                مجلة مليبار الرقمية
              </span>
            </Link>
          </div>

          {/* Center: 4 Primary Navigation Links with Instant Underlines */}
          <div className="hidden md:flex items-center gap-4 lg:gap-7 xl:gap-10 text-[13px] lg:text-[15px]">
            <Suspense
              fallback={NAV_LINKS.map((item) => (
                <NavLinkItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  active={false}
                />
              ))}
            >
              <DesktopNavLinksActive />
            </Suspense>
          </div>

          {/* End side (Left in RTL): Subscription Link + Editorial Search Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <Suspense
              fallback={
                <SubscribeHeaderPillView
                  active={false}
                  onClick={() => {
                    setMenuOpen(false);
                    setSearchOpen(false);
                  }}
                />
              }
            >
              <SubscribeHeaderPillActive
                onClick={() => {
                  setMenuOpen(false);
                  setSearchOpen(false);
                }}
              />
            </Suspense>

            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setMenuOpen(false);
              }}
              aria-label="بحث في الأرشيف والمكتبة"
              aria-expanded={searchOpen}
              className={`min-h-[44px] md:min-h-[40px] px-3.5 md:px-4 rounded-full border flex items-center gap-2.5 text-xs sm:text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C] ${
                searchOpen
                  ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF] shadow-sm"
                  : "border-[#D5BE94] bg-[#EFE2D1]/70 text-[#282421] hover:border-[#76232C] hover:bg-[#FFFDF9]"
              }`}
            >
              <Search
                className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                  searchOpen ? "text-[#FAF6EF]" : "text-[#76232C]"
                }`}
              />
              <span className="lg:hidden">بحث</span>
              <span className="hidden lg:inline text-[#77716A]">
                {searchOpen ? "إغلاق البحث" : "ابحث في الأرشيف..."}
              </span>
            </button>
          </div>
        </nav>

        {/* Mobile Backdrop & Animated Navigation Drawer */}
        {menuOpen && (
          <>
            <div
              aria-hidden="true"
              onClick={() => setMenuOpen(false)}
              className="md:hidden fixed inset-0 top-[67px] bg-[#282421]/30 z-40"
            />
            <div className="md:hidden relative z-50 border-t border-[#E3D8C9] bg-[#FAF6EF] py-4 space-y-4 max-h-[calc(100dvh-68px)] overflow-y-auto overscroll-contain animate-dropdown">
              <div className="grid grid-cols-2 gap-2">
                <Suspense
                  fallback={
                    <MobileNavLinksView
                      pathname=""
                      onNavigate={() => setMenuOpen(false)}
                    />
                  }
                >
                  <MobileNavLinksActive onNavigate={() => setMenuOpen(false)} />
                </Suspense>
              </div>

              <Suspense
                fallback={
                  <MobileSubscribeLinkView
                    active={false}
                    onNavigate={() => setMenuOpen(false)}
                  />
                }
              >
                <MobileSubscribeLinkActive
                  onNavigate={() => setMenuOpen(false)}
                />
              </Suspense>

              <div className="pt-3 border-t border-[#E3D8C9]">
                <p className="text-xs text-[#77716A] mb-2 font-medium">
                  أقسام الأرشيف:
                </p>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={getCategoryTargetHref(cat.slug)}
                      onClick={() => setMenuOpen(false)}
                      className="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-full border border-[#E3D8C9] bg-[#FFFDF9] text-xs font-medium text-[#244C3B] hover:border-[#244C3B] transition-colors duration-150"
                    >
                      {cat.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* Animated Search Modal / Dropdown */}
        {searchOpen && (
          <div className="border-t border-[#E3D8C9] py-4 sm:py-5 animate-dropdown">
            <div className="flex items-center gap-2 sm:gap-3 border border-[#D5BE94] bg-[#FFFDF9] rounded-xl px-3.5 sm:px-4 py-1.5 sm:py-2.5 focus-within:border-[#76232C] focus-within:ring-2 focus-within:ring-[#76232C]/20">
              <Search className="w-4 h-4 text-[#76232C] shrink-0" />
              <input
                ref={inputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="ابحث في العناوين، الملخصات، الكلمات المفتاحية، أو الكتب..."
                className="w-full min-h-[40px] md:min-h-0 bg-transparent text-base text-[#282421] placeholder:text-[#77716A] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  className="min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 inline-flex items-center justify-center text-xs font-bold text-[#77716A] hover:text-[#76232C] px-2 py-1"
                >
                  مسح
                </button>
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="إغلاق البحث"
                className="min-h-[44px] min-w-[44px] md:min-h-0 md:min-w-0 inline-flex items-center justify-center text-[#77716A] hover:text-[#282421] p-1"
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
                      className="min-h-[44px] md:min-h-0 inline-flex items-center px-3 py-1.5 rounded-full border border-[#E3D8C9] bg-[#EFE2D1]/55 text-[#282421] hover:border-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF] transition-colors duration-150"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              ) : searching || !activeResults ? (
                <p className="py-5 text-center text-xs text-[#77716A]">
                  جاري البحث في الأرشيف...
                </p>
              ) : activeResults.publications.length === 0 &&
                activeResults.books.length === 0 ? (
                <div className="py-5 text-center space-y-1.5">
                  <p className="text-sm font-bold text-[#282421]">
                    لم نعثر على نتائج مطابقة لعبارة «{searchQuery}»
                  </p>
                  <p className="text-xs text-[#77716A]">
                    جرّب كلمة أخرى أو انتقل إلى الأرشيف لتصفح جميع التصنيفات.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[55dvh] md:max-h-[340px] overflow-y-auto pl-1">
                  {activeResults.publications.map((pub) => (
                    <Link
                      key={`pub-${pub.id}`}
                      href={`/articles/${pub.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#76232C] transition-colors duration-150"
                    >
                      <FileText className="w-4 h-4 text-[#76232C] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#244C3B]">
                          {getCategoryLabel(pub.category)}
                          {pub.publishedAt.trim() ? (
                            <>
                              {" • "}
                              <span className="font-normal text-[#77716A]">
                                {formatArabicDate(pub.publishedAt)}
                              </span>
                            </>
                          ) : null}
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
                  {activeResults.books.map((book) => (
                    <Link
                      key={`book-${book.id}`}
                      href={`/books/${book.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-xl border border-[#E3D8C9] bg-[#FFFDF9] hover:border-[#244C3B] transition-colors duration-150"
                    >
                      <BookOpen className="w-4 h-4 text-[#244C3B] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-[11px] font-bold text-[#B89554]">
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
