"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FileText,
  BookOpen,
  UserCheck,
  LayoutDashboard,
  Plus,
  Pencil,
  Trash2,
  Star,
  Sparkles,
  LogOut,
  ExternalLink,
  Upload,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  FlaskConical,
} from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import { CATEGORIES, getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type {
  Book,
  Publication,
  ScholarMilestone,
  ScholarProfile,
  SessionUser,
} from "@/lib/types";

interface AdminStats {
  totalPubs: number;
  publishedPubs: number;
  draftPubs: number;
  featuredPubs: number;
  totalBooks: number;
  totalResearch: number;
  subscribers: number;
}

interface AdminDashboardClientProps {
  user: SessionUser;
  initialStats: AdminStats;
  initialPublications: Publication[];
  initialBooks: Book[];
  initialProfile: ScholarProfile;
}

type TabKey =
  | "overview"
  | "publications"
  | "editor"
  | "books"
  | "profile"
  | "account";

const STARTER_COVERS = [
  "/images/archive-library.jpg",
  "/images/essay-qalam.jpg",
  "/images/research-manuscripts.jpg",
  "/images/cover-poetry.jpg",
  "/images/cover-philosophy.jpg",
  "/images/cover-heritage.jpg",
];

export function AdminDashboardClient({
  user,
  initialStats,
  initialPublications,
  initialBooks,
  initialProfile,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [publications, setPublications] =
    useState<Publication[]>(initialPublications);
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [profile, setProfile] = useState<ScholarProfile>(initialProfile);
  const [stats, setStats] = useState<AdminStats>(initialStats);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Filter states for publications list
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSearch, setFilterSearch] = useState<string>("");

  // Publication Editor state
  const [editingPubId, setEditingPubId] = useState<number | null>(null);
  const [pubTitle, setPubTitle] = useState("");
  const [pubSlug, setPubSlug] = useState("");
  const [pubCategory, setPubCategory] = useState<string>("articles");
  const [pubExcerpt, setPubExcerpt] = useState("");
  const [pubContent, setPubContent] = useState("<p></p>");
  const [pubCover, setPubCover] = useState("/images/archive-library.jpg");
  const [pubAuthor, setPubAuthor] = useState(initialProfile.name);
  const [pubTags, setPubTags] = useState("");
  const [pubDate, setPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [pubFeatured, setPubFeatured] = useState(false);
  const [pubHeroFeatured, setPubHeroFeatured] = useState(false);
  const [pubBookId, setPubBookId] = useState<string>("");
  const [savingPub, setSavingPub] = useState(false);

  // Book Editor state
  const [editingBookId, setEditingBookId] = useState<number | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState(initialProfile.name);
  const [bookShort, setBookShort] = useState("");
  const [bookFull, setBookFull] = useState("");
  const [bookCover, setBookCover] = useState("/images/cover-poetry.jpg");
  const [bookYear, setBookYear] = useState("");
  const [bookPublisher, setBookPublisher] = useState("");
  const [bookPages, setBookPages] = useState("");
  const [bookEdition, setBookEdition] = useState("");
  const [bookIsbn, setBookIsbn] = useState("");
  const [bookToc, setBookToc] = useState("");
  const [bookFeatured, setBookFeatured] = useState(true);
  const [bookStatus, setBookStatus] = useState<"published" | "draft">("published");
  const [savingBook, setSavingBook] = useState(false);

  // Profile saving
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  function notify(type: "success" | "error", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  }

  async function refreshAllData() {
    const [pubsRes, booksRes, profRes] = await Promise.all([
      fetch("/api/admin/publications?status=all"),
      fetch("/api/admin/books"),
      fetch("/api/admin/profile"),
    ]);
    if (pubsRes.ok) {
      const pData = await pubsRes.json();
      const items: Publication[] = pData.items || [];
      setPublications(items);
      setStats((prev) => ({
        ...prev,
        totalPubs: items.length,
        publishedPubs: items.filter((x) => x.status === "published").length,
        draftPubs: items.filter((x) => x.status === "draft").length,
        featuredPubs: items.filter((x) => x.featured).length,
        totalResearch: items.filter((x) => x.category === "research").length,
      }));
    }
    if (booksRes.ok) {
      const bData = await booksRes.json();
      const bItems: Book[] = bData.items || [];
      setBooks(bItems);
      setStats((prev) => ({ ...prev, totalBooks: bItems.length }));
    }
    if (profRes.ok) {
      const prData = await profRes.json();
      if (prData.profile) setProfile(prData.profile);
    }
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      notify("error", data.error || "تعذر رفع الصورة.");
      return null;
    }
    notify("success", "تم رفع الصورة بنجاح.");
    return data.url;
  }

  function startNewPublication(defaultCategory = "articles") {
    setEditingPubId(null);
    setPubTitle("");
    setPubSlug("");
    setPubCategory(defaultCategory);
    setPubExcerpt("");
    setPubContent("<p></p>");
    setPubCover("/images/archive-library.jpg");
    setPubAuthor(profile.name);
    setPubTags("");
    setPubDate(new Date().toISOString().slice(0, 10));
    setPubFeatured(false);
    setPubHeroFeatured(false);
    setPubBookId("");
    setTab("editor");
  }

  function startEditPublication(item: Publication) {
    setEditingPubId(item.id);
    setPubTitle(item.title);
    setPubSlug(item.slug);
    setPubCategory(item.category);
    setPubExcerpt(item.excerpt);
    setPubContent(item.contentHtml);
    setPubCover(item.coverImage);
    setPubAuthor(item.authorName);
    setPubTags(item.tags.join("، "));
    setPubDate(item.publishedAt);
    setPubFeatured(item.featured);
    setPubHeroFeatured(item.heroFeatured);
    setPubBookId(item.bookId ? String(item.bookId) : "");
    setTab("editor");
  }

  async function savePublication(targetStatus: "published" | "draft") {
    if (!pubTitle.trim() || !pubExcerpt.trim()) {
      notify("error", "يرجى تعبئة العنوان والملخص قبل الحفظ.");
      return;
    }
    setSavingPub(true);
    try {
      const payload = {
        title: pubTitle,
        slug: pubSlug || undefined,
        category: pubCategory,
        excerpt: pubExcerpt,
        contentHtml: pubContent,
        coverImage: pubCover,
        authorName: pubAuthor,
        tags: pubTags,
        publishedAt: pubDate,
        featured: pubFeatured,
        heroFeatured: pubHeroFeatured,
        bookId: pubBookId ? Number(pubBookId) : null,
        status: targetStatus,
      };

      const url = editingPubId
        ? `/api/admin/publications/${editingPubId}`
        : "/api/admin/publications";
      const method = editingPubId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", data.error || "تعذر حفظ المنشور.");
        return;
      }
      await refreshAllData();
      notify(
        "success",
        targetStatus === "published"
          ? "تم نشر المادة في الأرشيف بنجاح."
          : "تم حفظ المسودة بنجاح."
      );
      setTab("publications");
    } finally {
      setSavingPub(false);
    }
  }

  async function quickTogglePub(
    item: Publication,
    field: "featured" | "heroFeatured" | "status"
  ) {
    const body =
      field === "status"
        ? { status: item.status === "published" ? "draft" : "published" }
        : field === "featured"
          ? { featured: !item.featured }
          : { heroFeatured: !item.heroFeatured };

    const res = await fetch(`/api/admin/publications/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      await refreshAllData();
      notify("success", "تم تحديث الحالة.");
    }
  }

  async function deletePublication(item: Publication) {
    if (!window.confirm(`هل أنت متأكد من حذف «${item.title}»؟`)) return;
    const res = await fetch(`/api/admin/publications/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refreshAllData();
      notify("success", "تم حذف المنشور.");
    }
  }

  function startNewBook() {
    setEditingBookId(null);
    setBookTitle("");
    setBookAuthor(profile.name);
    setBookShort("");
    setBookFull("");
    setBookCover("/images/cover-poetry.jpg");
    setBookYear("١٤٤٧ هـ / ٢٠٢٦ م");
    setBookPublisher("");
    setBookPages("");
    setBookEdition("");
    setBookIsbn("");
    setBookToc("");
    setBookFeatured(true);
    setBookStatus("published");
  }

  function startEditBook(book: Book) {
    setEditingBookId(book.id);
    setBookTitle(book.title);
    setBookAuthor(book.author);
    setBookShort(book.shortDescription);
    setBookFull(book.fullDescription);
    setBookCover(book.coverImage);
    setBookYear(book.publicationYear);
    setBookPublisher(book.publisher);
    setBookPages(book.pagesCount);
    setBookEdition(book.edition);
    setBookIsbn(book.isbn);
    setBookToc(book.toc.join("\n"));
    setBookFeatured(book.featured);
    setBookStatus(book.status);
  }

  async function saveBook(e: React.FormEvent) {
    e.preventDefault();
    setSavingBook(true);
    try {
      const payload = {
        title: bookTitle,
        author: bookAuthor,
        shortDescription: bookShort,
        fullDescription: bookFull || bookShort,
        coverImage: bookCover,
        publicationYear: bookYear,
        publisher: bookPublisher,
        pagesCount: bookPages,
        edition: bookEdition,
        isbn: bookIsbn,
        toc: bookToc,
        featured: bookFeatured,
        status: bookStatus,
      };
      const url = editingBookId
        ? `/api/admin/books/${editingBookId}`
        : "/api/admin/books";
      const method = editingBookId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", data.error || "تعذر حفظ الكتاب.");
        return;
      }
      await refreshAllData();
      startNewBook();
      notify("success", "تم حفظ بيانات الكتاب بنجاح.");
    } finally {
      setSavingBook(false);
    }
  }

  async function deleteBook(book: Book) {
    if (!window.confirm(`هل أنت متأكد من حذف الكتاب «${book.title}»؟`)) return;
    const res = await fetch(`/api/admin/books/${book.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await refreshAllData();
      notify("success", "تم حذف الكتاب.");
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      if (!res.ok) {
        notify("error", "تعذر تحديث السيرة الذاتية.");
        return;
      }
      await refreshAllData();
      notify("success", "تم تحديث السيرة الذاتية للأستاذ بنجاح.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setSavingPass(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify("error", data.error || "تعذر تحديث كلمة المرور.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      notify("success", data.message || "تم تحديث كلمة المرور.");
    } finally {
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const filteredPublications = publications.filter((p) => {
    if (filterCat !== "all" && p.category !== filterCat) return false;
    if (filterStatus !== "all" && p.status !== filterStatus) return false;
    if (filterSearch.trim()) {
      const q = filterSearch.trim().toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const navTabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    {
      key: "overview",
      label: "نظرة عامة",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: "publications",
      label: "المقالات والبحوث",
      icon: <FileText className="w-4 h-4" />,
    },
    {
      key: "editor",
      label: editingPubId ? "تعديل منشور" : "كتابة منشور",
      icon: <Plus className="w-4 h-4" />,
    },
    {
      key: "books",
      label: "الكتب",
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      key: "profile",
      label: "سيرة الأستاذ",
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      key: "account",
      label: "الحساب والأمان",
      icon: <KeyRound className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8EBDD] text-[#24211E]">
      {/* Top CMS Bar */}
      <header className="sticky top-0 z-40 border-b border-[#D9C9B5] bg-[#FBF3EA]/95 backdrop-blur-md">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-2xl font-extrabold text-[#B51F28] font-reading"
            >
              الإرشاد
            </Link>
            <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold text-[#6A5F55]">
              نظام إدارة الأرشيف
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold hover:border-[#B51F28] hover:text-[#B51F28] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">معاينة الموقع</span>
            </Link>

            <span className="hidden md:inline text-xs text-[#6A5F55]">
              {user.email}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#24211E] text-[#F8EBDD] text-xs font-bold hover:bg-[#B51F28] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 max-w-sm rounded-xl border border-[#D9C9B5] bg-[#181512] text-[#F8EBDD] px-4 py-3 shadow-xl flex items-center gap-2.5 text-xs font-bold animate-editorial">
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#B51F28] shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="max-w-[1260px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Horizontal Tabs */}
        <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-2">
          {navTabs.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  if (t.key === "editor" && tab !== "editor") {
                    startNewPublication("articles");
                  } else {
                    setTab(t.key);
                  }
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                  active
                    ? "bg-[#B51F28] text-[#F8EBDD]"
                    : "text-[#24211E] hover:bg-[#F8EBDD]"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>

        {/* TAB 1: OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6 animate-editorial">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "إجمالي المواد", value: stats.totalPubs },
                { label: "المنشور حالياً", value: stats.publishedPubs },
                { label: "المسودات", value: stats.draftPubs },
                { label: "المختارات", value: stats.featuredPubs },
                { label: "البحوث والدراسات", value: stats.totalResearch },
                { label: "الكتب المؤرشفة", value: stats.totalBooks },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-4 space-y-1"
                >
                  <span className="text-xs text-[#6A5F55]">{stat.label}</span>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#B51F28]">
                    {toArabicDigits(stat.value)}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => startNewPublication("articles")}
                className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 text-right hover:border-[#B51F28] transition-colors space-y-2"
              >
                <Plus className="w-6 h-6 text-[#B51F28]" />
                <h3 className="text-lg font-bold">نشر مقال أو قصيدة جديدة</h3>
                <p className="text-xs text-[#6A5F55]">
                  افتح المحرر العربي المتكامل لكتابة نص جديد وتنسيقه مع الصور.
                </p>
              </button>

              <button
                type="button"
                onClick={() => startNewPublication("research")}
                className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 text-right hover:border-[#B51F28] transition-colors space-y-2"
              >
                <FlaskConical className="w-6 h-6 text-[#B51F28]" />
                <h3 className="text-lg font-bold">إضافة بحث أو دراسة</h3>
                <p className="text-xs text-[#6A5F55]">
                  أضف دراسة علمية محكمة لقسم البحوث والدراسات.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  startNewBook();
                  setTab("books");
                }}
                className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 text-right hover:border-[#B51F28] transition-colors space-y-2"
              >
                <BookOpen className="w-6 h-6 text-[#B51F28]" />
                <h3 className="text-lg font-bold">إدارة الكتب والمؤلفات</h3>
                <p className="text-xs text-[#6A5F55]">
                  تعديل أغلفة الكتب، بيانات النشر، وفهارس الأبواب.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: PUBLICATIONS LIST */}
        {tab === "publications" && (
          <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-7 space-y-5 animate-editorial">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-bold">إدارة المقالات والبحوث والشعر</h2>
              <button
                type="button"
                onClick={() => startNewPublication("articles")}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>منشور جديد</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="search"
                value={filterSearch}
                onChange={(e) => setFilterSearch(e.target.value)}
                placeholder="بحث بالعنوان أو الوسم..."
                className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#B51F28]"
              />
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#B51F28]"
              >
                <option value="all">كل التصنيفات</option>
                {CATEGORIES.filter((c) => c.slug !== "books").map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs sm:text-sm focus:outline-none focus:border-[#B51F28]"
              >
                <option value="all">جميع الحالات</option>
                <option value="published">منشور</option>
                <option value="draft">مسودة</option>
              </select>
            </div>

            <div className="space-y-3">
              {filteredPublications.length === 0 ? (
                <p className="text-sm text-[#6A5F55] py-8 text-center">
                  لا توجد منشورات مطابقة للتصفية الحالية.
                </p>
              ) : (
                filteredPublications.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="w-16 h-14 rounded-lg object-cover border border-[#D9C9B5] shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded border border-[#D9C9B5] bg-[#FBF3EA] font-bold">
                            {getCategoryLabel(item.category)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              item.status === "published"
                                ? "bg-emerald-900/10 text-emerald-900"
                                : "bg-amber-900/10 text-amber-900"
                            }`}
                          >
                            {item.status === "published" ? "منشور" : "مسودة"}
                          </span>
                          <span className="text-[#6A5F55]">
                            {formatArabicDate(item.publishedAt)}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#B51F28] font-reading truncate">
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => quickTogglePub(item, "heroFeatured")}
                        title="تثبيت في العرض الرئيسي"
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                          item.heroFeatured
                            ? "bg-[#B51F28] border-[#B51F28] text-[#F8EBDD]"
                            : "bg-[#FBF3EA] border-[#D9C9B5] text-[#6A5F55]"
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>افتتاحي</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => quickTogglePub(item, "featured")}
                        title="تثبيت في المختارات"
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 ${
                          item.featured
                            ? "bg-[#24211E] border-[#24211E] text-[#F8EBDD]"
                            : "bg-[#FBF3EA] border-[#D9C9B5] text-[#6A5F55]"
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>مختار</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => quickTogglePub(item, "status")}
                        className="px-2.5 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-medium hover:border-[#B51F28]"
                      >
                        {item.status === "published" ? "إلى مسودة" : "نشر"}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditPublication(item)}
                        className="px-3 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold inline-flex items-center gap-1 hover:border-[#B51F28] hover:text-[#B51F28]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => deletePublication(item)}
                        className="p-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-[#B51F28] hover:bg-[#B51F28] hover:text-[#F8EBDD]"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ARTICLE / PUBLICATION EDITOR */}
        {tab === "editor" && (
          <div className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-8 space-y-6 animate-editorial">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D9C9B5]">
              <h2 className="text-xl font-bold">
                {editingPubId ? "تعديل المنشور" : "إنشاء منشور عربي جديد"}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingPub}
                  onClick={() => savePublication("draft")}
                  className="px-4 py-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold hover:border-[#24211E]"
                >
                  حفظ كمسودة
                </button>
                <button
                  type="button"
                  disabled={savingPub}
                  onClick={() => savePublication("published")}
                  className="px-5 py-2 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F]"
                >
                  {savingPub ? "جاري الحفظ..." : "نشر في الأرشيف"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold">العنوان العربي</label>
                  <input
                    type="text"
                    value={pubTitle}
                    onChange={(e) => setPubTitle(e.target.value)}
                    placeholder="اكتب عنوان المقال أو البحث أو القصيدة..."
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-3 text-base font-bold font-reading focus:outline-none focus:border-[#B51F28]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold">
                    المقدمة / الملخص الموجز
                  </label>
                  <textarea
                    rows={3}
                    value={pubExcerpt}
                    onChange={(e) => setPubExcerpt(e.target.value)}
                    placeholder="ملخص تحريري يظهر في البطاقات وأعلى المقال..."
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-2.5 text-sm leading-relaxed focus:outline-none focus:border-[#B51F28]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold">
                    المحتوى الكامل (المحرر العربي)
                  </label>
                  <RichTextEditor value={pubContent} onChange={setPubContent} />
                </div>
              </div>

              <div className="lg:col-span-4 space-y-4">
                {/* Cover Image Upload & Preview */}
                <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 space-y-3">
                  <label className="text-xs font-bold block">صورة الغلاف</label>
                  <div className="overflow-hidden rounded-lg border border-[#D9C9B5] aspect-[16/10] bg-[#F1E5D6]">
                    <img
                      src={pubCover}
                      alt="غلاف"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28]">
                    <Upload className="w-3.5 h-3.5 text-[#B51F28]" />
                    <span>رفع صورة غلاف من الجهاز</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImageFile(file);
                        if (url) setPubCover(url);
                      }}
                    />
                  </label>

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {STARTER_COVERS.map((img) => (
                      <button
                        key={img}
                        type="button"
                        onClick={() => setPubCover(img)}
                        className={`rounded overflow-hidden border-2 aspect-[16/10] ${
                          pubCover === img
                            ? "border-[#B51F28]"
                            : "border-transparent opacity-75 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={img}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Metadata Sidebar */}
                <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold">التصنيف</label>
                    <select
                      value={pubCategory}
                      onChange={(e) => setPubCategory(e.target.value)}
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs font-medium"
                    >
                      {CATEGORIES.filter((c) => c.slug !== "books").map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">تاريخ النشر</label>
                    <input
                      type="date"
                      value={pubDate}
                      onChange={(e) => setPubDate(e.target.value)}
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">اسم الكاتب</label>
                    <input
                      type="text"
                      value={pubAuthor}
                      onChange={(e) => setPubAuthor(e.target.value)}
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">
                      الوسوم (افصل بينها بفاصلة)
                    </label>
                    <input
                      type="text"
                      value={pubTags}
                      onChange={(e) => setPubTags(e.target.value)}
                      placeholder="الفكر، الأدب، التراث"
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">
                      الرابط الدائم (اختياري)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={pubSlug}
                      onChange={(e) => setPubSlug(e.target.value)}
                      placeholder="يُنشأ تلقائياً"
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs text-left"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">
                      ربط بكتاب (اختياري)
                    </label>
                    <select
                      value={pubBookId}
                      onChange={(e) => setPubBookId(e.target.value)}
                      className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs"
                    >
                      <option value="">بدون ربط بكتاب</option>
                      {books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2 space-y-2 border-t border-[#D9C9B5]">
                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pubFeatured}
                        onChange={(e) => setPubFeatured(e.target.checked)}
                        className="accent-[#B51F28]"
                      />
                      <span>عرض في قسم «مقالات مختارة»</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pubHeroFeatured}
                        onChange={(e) => setPubHeroFeatured(e.target.checked)}
                        className="accent-[#B51F28]"
                      />
                      <span>تثبيت في شريط العرض الرئيسي</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: BOOKS MANAGEMENT */}
        {tab === "books" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-editorial">
            <form
              onSubmit={saveBook}
              className="lg:col-span-5 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#D9C9B5]">
                <h2 className="text-lg font-bold">
                  {editingBookId ? "تعديل بيانات الكتاب" : "إضافة كتاب جديد"}
                </h2>
                {editingBookId && (
                  <button
                    type="button"
                    onClick={startNewBook}
                    className="text-xs font-bold text-[#B51F28]"
                  >
                    + كتاب جديد
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={bookCover}
                  alt="غلاف الكتاب"
                  className="w-20 h-28 rounded-lg object-cover border border-[#D9C9B5]"
                />
                <label className="cursor-pointer inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] text-xs font-bold hover:border-[#B51F28]">
                  <Upload className="w-3.5 h-3.5 text-[#B51F28]" />
                  <span>رفع غلاف الكتاب</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const url = await uploadImageFile(file);
                      if (url) setBookCover(url);
                    }}
                  />
                </label>
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  required
                  value={bookTitle}
                  onChange={(e) => setBookTitle(e.target.value)}
                  placeholder="عنوان الكتاب"
                  className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm font-bold"
                />
                <input
                  type="text"
                  required
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  placeholder="المؤلف"
                  className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  value={bookShort}
                  onChange={(e) => setBookShort(e.target.value)}
                  placeholder="وصف مختصر للكتاب"
                  className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs"
                />
                <textarea
                  rows={4}
                  value={bookFull}
                  onChange={(e) => setBookFull(e.target.value)}
                  placeholder="التعريف الكامل للكتاب"
                  className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={bookYear}
                    onChange={(e) => setBookYear(e.target.value)}
                    placeholder="سنة النشر"
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={bookPages}
                    onChange={(e) => setBookPages(e.target.value)}
                    placeholder="عدد الصفحات"
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={bookPublisher}
                    onChange={(e) => setBookPublisher(e.target.value)}
                    placeholder="دار النشر"
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={bookEdition}
                    onChange={(e) => setBookEdition(e.target.value)}
                    placeholder="الطبعة"
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3 py-2 text-xs"
                  />
                </div>
                <textarea
                  rows={3}
                  value={bookToc}
                  onChange={(e) => setBookToc(e.target.value)}
                  placeholder="فصول الكتاب (كل فصل في سطر)"
                  className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2 text-xs"
                />
                <div className="flex items-center justify-between text-xs">
                  <select
                    value={bookStatus}
                    onChange={(e) =>
                      setBookStatus(e.target.value as "published" | "draft")
                    }
                    className="rounded-lg border border-[#D9C9B5] bg-[#F8EBDD] px-3 py-1.5"
                  >
                    <option value="published">منشور</option>
                    <option value="draft">مسودة</option>
                  </select>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={bookFeatured}
                      onChange={(e) => setBookFeatured(e.target.checked)}
                      className="accent-[#B51F28]"
                    />
                    <span>عرض في واجهة الكتب</span>
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingBook}
                className="w-full py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F]"
              >
                {savingBook
                  ? "جاري الحفظ..."
                  : editingBookId
                    ? "تحديث الكتاب"
                    : "حفظ الكتاب"}
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-bold">الكتب المسجلة ({toArabicDigits(books.length)})</h2>
              <div className="space-y-3">
                {books.map((book) => (
                  <div
                    key={book.id}
                    className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={book.coverImage}
                        alt={book.title}
                        className="w-14 h-20 rounded-lg object-cover border border-[#D9C9B5] shrink-0"
                      />
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-base font-bold text-[#B51F28] font-reading truncate">
                          {book.title}
                        </h3>
                        <p className="text-xs text-[#6A5F55]">
                          {book.author} • {book.publicationYear}
                        </p>
                        <p className="text-xs text-[#24211E]/75 line-clamp-1">
                          {book.shortDescription}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditBook(book)}
                        className="px-3 py-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28]"
                      >
                        تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBook(book)}
                        className="p-1.5 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] text-[#B51F28] hover:bg-[#B51F28] hover:text-[#F8EBDD]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SCHOLAR PROFILE */}
        {tab === "profile" && (
          <form
            onSubmit={saveProfile}
            className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-5 sm:p-8 space-y-6 animate-editorial"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#D9C9B5]">
              <h2 className="text-xl font-bold">
                تحديث السيرة الذاتية للأستاذ ومعلومات المنصة
              </h2>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F]"
              >
                {savingProfile ? "جاري الحفظ..." : "حفظ التغييرات"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 space-y-3 text-center">
                  <img
                    src={profile.portraitUrl}
                    alt={profile.name}
                    className="w-36 h-44 rounded-xl object-cover mx-auto border border-[#D9C9B5]"
                  />
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D9C9B5] bg-[#FBF3EA] text-xs font-bold hover:border-[#B51F28]">
                    <Upload className="w-3.5 h-3.5 text-[#B51F28]" />
                    <span>تغيير صورة الأستاذ</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const url = await uploadImageFile(file);
                        if (url) setProfile({ ...profile, portraitUrl: url });
                      }}
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-4 space-y-3">
                  <h3 className="text-xs font-bold">روابط التواصل</h3>
                  <input
                    type="text"
                    dir="ltr"
                    value={profile.contactEmail}
                    onChange={(e) =>
                      setProfile({ ...profile, contactEmail: e.target.value })
                    }
                    placeholder="البريد الإلكتروني للتواصل"
                    className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={profile.socialX}
                    onChange={(e) =>
                      setProfile({ ...profile, socialX: e.target.value })
                    }
                    placeholder="رابط منصة إكس"
                    className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={profile.socialInstagram}
                    onChange={(e) =>
                      setProfile({ ...profile, socialInstagram: e.target.value })
                    }
                    placeholder="رابط إنستغرام"
                    className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs text-left"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    value={profile.socialTelegram}
                    onChange={(e) =>
                      setProfile({ ...profile, socialTelegram: e.target.value })
                    }
                    placeholder="رابط تيليغرام"
                    className="w-full rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-3 py-2 text-xs text-left"
                  />
                </div>
              </div>

              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold">اسم الأستاذ</label>
                    <input
                      type="text"
                      value={profile.name}
                      onChange={(e) =>
                        setProfile({ ...profile, name: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold">الصفة العلمية</label>
                    <input
                      type="text"
                      value={profile.title}
                      onChange={(e) =>
                        setProfile({ ...profile, title: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold">الشعار التعريفي للمنصة</label>
                  <input
                    type="text"
                    value={profile.tagline}
                    onChange={(e) =>
                      setProfile({ ...profile, tagline: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold">نبذة مختصرة</label>
                  <textarea
                    rows={3}
                    value={profile.shortBio}
                    onChange={(e) =>
                      setProfile({ ...profile, shortBio: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold">التكوين العلمي والدراسة</label>
                  <textarea
                    rows={3}
                    value={profile.education}
                    onChange={(e) =>
                      setProfile({ ...profile, education: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold">الإسهامات الأدبية</label>
                  <textarea
                    rows={3}
                    value={profile.literaryContributions}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        literaryContributions: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold">الرحلة الفكرية</label>
                  <textarea
                    rows={3}
                    value={profile.intellectualJourney}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        intellectualJourney: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-3.5 py-2.5 text-sm leading-relaxed"
                  />
                </div>

                {/* Milestones Editor */}
                <div className="space-y-3 pt-2 border-t border-[#D9C9B5]">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold">المحطات العلمية</label>
                    <button
                      type="button"
                      onClick={() =>
                        setProfile({
                          ...profile,
                          milestones: [
                            ...profile.milestones,
                            { year: "", title: "", description: "" },
                          ],
                        })
                      }
                      className="text-xs font-bold text-[#B51F28]"
                    >
                      + إضافة محطة
                    </button>
                  </div>

                  {profile.milestones.map((m: ScholarMilestone, idx: number) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#D9C9B5] bg-[#F8EBDD]/70 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
                    >
                      <input
                        type="text"
                        value={m.year}
                        placeholder="السنة"
                        onChange={(e) => {
                          const next = [...profile.milestones];
                          next[idx] = { ...m, year: e.target.value };
                          setProfile({ ...profile, milestones: next });
                        }}
                        className="sm:col-span-3 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={m.title}
                        placeholder="العنوان"
                        onChange={(e) => {
                          const next = [...profile.milestones];
                          next[idx] = { ...m, title: e.target.value };
                          setProfile({ ...profile, milestones: next });
                        }}
                        className="sm:col-span-8 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-2.5 py-1.5 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = profile.milestones.filter(
                            (_, i) => i !== idx
                          );
                          setProfile({ ...profile, milestones: next });
                        }}
                        className="sm:col-span-1 text-[#B51F28] text-xs font-bold"
                      >
                        حذف
                      </button>
                      <input
                        type="text"
                        value={m.description}
                        placeholder="الوصف"
                        onChange={(e) => {
                          const next = [...profile.milestones];
                          next[idx] = { ...m, description: e.target.value };
                          setProfile({ ...profile, milestones: next });
                        }}
                        className="sm:col-span-12 rounded-lg border border-[#D9C9B5] bg-[#FBF3EA] px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB 6: ACCOUNT SECURITY */}
        {tab === "account" && (
          <form
            onSubmit={handlePasswordChange}
            className="max-w-lg rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 space-y-4 animate-editorial"
          >
            <h2 className="text-lg font-bold">تغيير كلمة مرور المشرف</h2>
            <div className="space-y-1">
              <label className="text-xs font-bold">كلمة المرور الحالية</label>
              <input
                type="password"
                required
                dir="ltr"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-2.5 text-sm text-left"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold">
                كلمة المرور الجديدة (٨ أحرف فأكثر)
              </label>
              <input
                type="password"
                required
                minLength={8}
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-2.5 text-sm text-left"
              />
            </div>
            <button
              type="submit"
              disabled={savingPass}
              className="px-6 py-2.5 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-xs font-bold hover:bg-[#96171F]"
            >
              {savingPass ? "جاري التحديث..." : "تحديث كلمة المرور"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
