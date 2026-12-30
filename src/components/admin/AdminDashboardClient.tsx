"use client";

import React, { useRef, useState } from "react";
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
  Mail,
  Bell,
  Download,
  Menu,
  X,
  Database,
  ShieldAlert,
  Search,
  MessageSquare,
} from "lucide-react";
import { RichTextEditor } from "./RichTextEditor";
import {
  CATEGORIES,
  getCategoryLabel,
  getLegacyCategoryAdminLabel,
  isLegacyArchiveCategory,
  isValidCategory,
  resolvePublicContactEmail,
} from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import type {
  AdminStats,
  Book,
  ContactMessage,
  ContactMessageCounts,
  ContactMessageStatus,
  InfrastructureStatus,
  NotificationCampaign,
  Publication,
  ScholarMilestone,
  ScholarProfile,
  SessionUser,
  Subscriber,
} from "@/lib/types";

interface AdminDashboardClientProps {
  user: SessionUser;
  initialStats: AdminStats;
  initialPublications: Publication[];
  initialBooks: Book[];
  initialProfile: ScholarProfile;
  initialSubscribers: Subscriber[];
  initialContactMessages: ContactMessage[];
  initialContactCounts: ContactMessageCounts;
  contactTableReady: boolean;
  initialCampaigns: NotificationCampaign[];
  infrastructure: InfrastructureStatus;
}

type TabKey =
  | "overview"
  | "publications"
  | "editor"
  | "books"
  | "subscribers"
  | "contacts"
  | "notifications"
  | "profile"
  | "account";

const STARTER_COVERS: Array<{ src: string; label: string }> = [
  { src: "/images/archive-library.jpg", label: "خزانة المخطوطات التاريخية" },
  { src: "/images/essay-qalam.jpg", label: "القلم والقرطاس والمحبرة" },
  { src: "/images/research-manuscripts.jpg", label: "مخطوطات التحقيق والبحث" },
  { src: "/images/editorial/asala-muasara-dialogue.jpg", label: "مقارنة التراث والفكر الحديث" },
  { src: "/images/editorial/fajr-arches-poetry.jpg", label: "أروقة الفجر والشعر" },
  { src: "/images/editorial/slow-reading-desk.jpg", label: "مائدة القراءة المتأنية" },
  { src: "/images/editorial/ethical-reason-scales.jpg", label: "ميزان الفلسفة الأخلاقية" },
  { src: "/images/editorial/archival-editorial-dossier.jpg", label: "أضابير الأرشيف الأدبي" },
  { src: "/images/editorial/muhaddithat-manuscripts.jpg", label: "مخطوطات ومسانيد المحدثات" },
  { src: "/images/editorial/indian-madrasa-heritage.jpg", label: "فناء المدرسة التراثية في الهند" },
];

export function AdminDashboardClient({
  user,
  initialStats,
  initialPublications,
  initialBooks,
  initialProfile,
  initialSubscribers,
  initialContactMessages,
  initialContactCounts,
  contactTableReady,
  initialCampaigns,
  infrastructure,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [publications, setPublications] =
    useState<Publication[]>(initialPublications);
  const [books, setBooks] = useState<Book[]>(initialBooks);
  const [profile, setProfile] = useState<ScholarProfile>(() => ({
    ...initialProfile,
    contactEmail: resolvePublicContactEmail(initialProfile.contactEmail),
  }));
  const [subscribers, setSubscribers] =
    useState<Subscriber[]>(initialSubscribers);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>(
    initialContactMessages
  );
  const [contactCounts, setContactCounts] =
    useState<ContactMessageCounts>(initialContactCounts);
  const [isContactTableReady, setIsContactTableReady] =
    useState<boolean>(contactTableReady);
  const [campaigns, setCampaigns] =
    useState<NotificationCampaign[]>(initialCampaigns);
  const [stats, setStats] = useState<AdminStats>(initialStats);
  const [infra, setInfra] = useState<InfrastructureStatus>(infrastructure);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<{
    type: "publication" | "book" | "subscriber" | "contact";
    id: number;
    label: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Filter states for publications list
  const [filterCat, setFilterCat] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSearch, setFilterSearch] = useState<string>("");

  // Subscriber filters
  const [subSearch, setSubSearch] = useState<string>("");
  const [subStatusFilter, setSubStatusFilter] = useState<
    "all" | "active" | "unsubscribed"
  >("all");

  // Contact enquiry filters
  const [contactSearch, setContactSearch] = useState<string>("");
  const [contactStatusFilter, setContactStatusFilter] = useState<
    "all" | ContactMessageStatus
  >("all");
  const [busyContactId, setBusyContactId] = useState<number | null>(null);

  // Publication Editor state
  const [editingPubId, setEditingPubId] = useState<number | null>(null);
  const [editingPubPrevStatus, setEditingPubPrevStatus] = useState<
    "draft" | "published" | null
  >(null);
  const [editingPubNotifiedAt, setEditingPubNotifiedAt] = useState<
    string | null
  >(null);
  const [pubTitle, setPubTitle] = useState("");
  const [pubSlug, setPubSlug] = useState("");
  const [pubCategory, setPubCategory] = useState<string>("articles");
  const [pubExcerpt, setPubExcerpt] = useState("");
  const [pubContent, setPubContent] = useState("<p></p>");
  const [pubCover, setPubCover] = useState("");
  const [pubAuthor, setPubAuthor] = useState(initialProfile.name);
  const [pubTags, setPubTags] = useState("");
  const [pubDate, setPubDate] = useState(new Date().toISOString().slice(0, 10));
  const [pubFeatured, setPubFeatured] = useState(false);
  const [pubHeroFeatured, setPubHeroFeatured] = useState(false);
  const [pubBookId, setPubBookId] = useState<string>("");
  const [pubSendEmail, setPubSendEmail] = useState(true);
  const [savingPub, setSavingPub] = useState(false);

  // Book Editor state
  const [editingBookId, setEditingBookId] = useState<number | null>(null);
  const [editingBookPrevStatus, setEditingBookPrevStatus] = useState<
    "draft" | "published" | null
  >(null);
  const [editingBookNotifiedAt, setEditingBookNotifiedAt] = useState<
    string | null
  >(null);
  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState(initialProfile.name);
  const [bookShort, setBookShort] = useState("");
  const [bookFull, setBookFull] = useState("");
  const [bookCover, setBookCover] = useState("");
  const [bookYear, setBookYear] = useState("١٤٤٧ هـ");
  const [bookPublisher, setBookPublisher] = useState("مجلة مليبار الرقمية");
  const [bookPages, setBookPages] = useState("");
  const [bookEdition, setBookEdition] = useState("الإصدار الأول");
  const [bookIsbn, setBookIsbn] = useState("");
  const [bookToc, setBookToc] = useState("");
  const [bookFeatured, setBookFeatured] = useState(true);
  const [bookStatus, setBookStatus] = useState<"published" | "draft">(
    "published"
  );
  const [bookSendEmail, setBookSendEmail] = useState(true);
  const [savingBook, setSavingBook] = useState(false);

  // Profile & account state
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [busyPubId, setBusyPubId] = useState<number | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bookFormRef = useRef<HTMLFormElement>(null);

  function notify(type: "success" | "error", text: string) {
    setToast({ type, text });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  }

  async function refreshAllData() {
    const [pubsRes, booksRes, profRes, subsRes, contactsRes, ovRes] =
      await Promise.all([
        fetch("/api/admin/publications?status=all&pageSize=100"),
        fetch("/api/admin/books"),
        fetch("/api/admin/profile"),
        fetch("/api/admin/subscribers?status=all"),
        fetch("/api/admin/contacts?status=all"),
        fetch("/api/admin/overview"),
      ]);

    if (pubsRes.ok) {
      const pData = await pubsRes.json();
      setPublications(pData.items || []);
    }
    if (booksRes.ok) {
      const bData = await booksRes.json();
      setBooks(bData.items || []);
    }
    if (profRes.ok) {
      const prData = await profRes.json();
      if (prData.profile) {
        setProfile({
          ...prData.profile,
          contactEmail: resolvePublicContactEmail(prData.profile.contactEmail),
        });
      }
    }
    if (subsRes.ok) {
      const sData = await subsRes.json();
      setSubscribers(sData.items || []);
    }
    if (contactsRes.ok) {
      const cData = await contactsRes.json();
      setContactMessages(cData.items || []);
      if (cData.counts) setContactCounts(cData.counts);
      if (typeof cData.tableReady === "boolean") {
        setIsContactTableReady(cData.tableReady);
      }
    }
    if (ovRes.ok) {
      const oData = await ovRes.json();
      if (oData.stats) setStats(oData.stats);
      if (oData.campaigns) setCampaigns(oData.campaigns);
      if (oData.infrastructure) setInfra(oData.infrastructure);
    }
  }

  async function updateContactStatus(id: number, status: ContactMessageStatus) {
    setBusyContactId(id);
    try {
      const res = await fetch(`/api/admin/contacts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر تحديث حالة الرسالة.");
        return;
      }
      await refreshAllData();
      notify("success", "تم تحديث حالة الرسالة بنجاح.");
    } finally {
      setBusyContactId(null);
    }
  }

  async function uploadImageFile(file: File): Promise<string | null> {
    setUploadingCover(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر رفع الصورة.");
        return null;
      }
      notify("success", "تم رفع الصورة بنجاح.");
      return data.url;
    } catch {
      notify("error", "تعذر الاتصال بالخادم أثناء رفع الصورة.");
      return null;
    } finally {
      setUploadingCover(false);
    }
  }

  function startNewPublication(defaultCategory = "articles") {
    setEditingPubId(null);
    setEditingPubPrevStatus(null);
    setEditingPubNotifiedAt(null);
    setPubTitle("");
    setPubSlug("");
    setPubCategory(defaultCategory);
    setPubExcerpt("");
    setPubContent("<p></p>");
    setPubCover("");
    setPubAuthor(profile.name || "قسم التحرير");
    setPubTags("");
    setPubDate(new Date().toISOString().slice(0, 10));
    setPubFeatured(false);
    setPubHeroFeatured(false);
    setPubBookId("");
    setPubSendEmail(true);
    setTab("editor");
    setSidebarOpen(false);
  }

  function startEditPublication(item: Publication) {
    setEditingPubId(item.id);
    setEditingPubPrevStatus(item.status);
    setEditingPubNotifiedAt(item.notificationSentAt ?? null);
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
    // Default unchecked if already published/notified; eligible when editing a draft
    setPubSendEmail(item.status === "draft" && !item.notificationSentAt);
    setTab("editor");
    setSidebarOpen(false);
  }

  const pubCanNotifyOnPublish =
    !editingPubId ||
    (editingPubPrevStatus === "draft" && !editingPubNotifiedAt);

  async function savePublication(targetStatus: "published" | "draft") {
    const plainContent = pubContent
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/gi, " ")
      .trim();
    if (!pubTitle.trim() || !pubExcerpt.trim() || !plainContent) {
      notify("error", "يرجى تعبئة العنوان والملخص ومحتوى المادة قبل الحفظ.");
      return;
    }
    if (!isValidCategory(pubCategory)) {
      notify("error", "يرجى اختيار أحد التصنيفات الخمسة المعتمدة.");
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
        sendNotification:
          targetStatus === "published" && pubCanNotifyOnPublish && pubSendEmail,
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر حفظ المنشور.");
        return;
      }
      await refreshAllData();

      if (targetStatus === "draft") {
        notify("success", "تم حفظ المسودة بنجاح (دون إرسال إشعارات).");
      } else if (data?.notification?.message) {
        notify("success", data.notification.message);
      } else {
        notify("success", "تم نشر المادة في الأرشيف بنجاح.");
      }
      setTab("publications");
    } finally {
      setSavingPub(false);
    }
  }

  async function quickTogglePub(
    item: Publication,
    field: "featured" | "heroFeatured" | "status"
  ) {
    if (busyPubId === item.id) return;
    setBusyPubId(item.id);
    try {
      const body =
        field === "status"
          ? {
              status: item.status === "published" ? "draft" : "published",
              sendNotification: false,
            }
          : field === "featured"
            ? { featured: !item.featured }
            : { heroFeatured: !item.heroFeatured };

      const res = await fetch(`/api/admin/publications/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        await refreshAllData();
        notify("success", "تم تحديث الحالة بنجاح.");
      } else {
        notify("error", data?.error || "تعذر تحديث الحالة.");
      }
    } finally {
      setBusyPubId(null);
    }
  }

  function startNewBook() {
    setEditingBookId(null);
    setEditingBookPrevStatus(null);
    setEditingBookNotifiedAt(null);
    setBookTitle("");
    setBookAuthor(profile.name || "هيئة تحرير مجلة مليبار الرقمية");
    setBookShort("");
    setBookFull("");
    setBookCover("");
    setBookYear("١٤٤٧ هـ");
    setBookPublisher("مجلة مليبار الرقمية");
    setBookPages("");
    setBookEdition("الإصدار الأول");
    setBookIsbn("");
    setBookToc("");
    setBookFeatured(true);
    setBookStatus("published");
    setBookSendEmail(true);
  }

  function startEditBook(book: Book) {
    setEditingBookId(book.id);
    setEditingBookPrevStatus(book.status);
    setEditingBookNotifiedAt(book.notificationSentAt ?? null);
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
    setTimeout(() => {
      bookFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    setBookStatus(book.status);
    setBookSendEmail(book.status === "draft" && !book.notificationSentAt);
  }

  const bookCanNotifyOnPublish =
    !editingBookId ||
    (editingBookPrevStatus === "draft" && !editingBookNotifiedAt);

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
        sendNotification:
          bookStatus === "published" && bookCanNotifyOnPublish && bookSendEmail,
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر حفظ الكتاب.");
        return;
      }
      await refreshAllData();
      startNewBook();
      if (data?.notification?.message) {
        notify("success", data.notification.message);
      } else {
        notify("success", "تم حفظ بيانات الكتاب بنجاح.");
      }
    } finally {
      setSavingBook(false);
    }
  }

  async function executeConfirmedDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      const endpoint =
        confirmTarget.type === "publication"
          ? `/api/admin/publications/${confirmTarget.id}`
          : confirmTarget.type === "book"
            ? `/api/admin/books/${confirmTarget.id}`
            : confirmTarget.type === "contact"
              ? `/api/admin/contacts/${confirmTarget.id}`
              : `/api/admin/subscribers/${confirmTarget.id}`;

      const res = await fetch(endpoint, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر إتمام عملية الحذف.");
        return;
      }
      await refreshAllData();
      notify("success", `تم حذف «${confirmTarget.label}» بنجاح.`);
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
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
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر تحديث السيرة الذاتية.");
        return;
      }
      await refreshAllData();
      notify("success", "تم تحديث بيانات المنصة والسيرة بنجاح.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notify("error", "كلمتا المرور الجديدتان غير متطابقتين.");
      return;
    }
    setSavingPass(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data?.error || "تعذر تحديث كلمة المرور.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify("success", data?.message || "تم تحديث كلمة المرور.");
    } finally {
      setSavingPass(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  const filteredPublications = publications.filter((p) => {
    if (filterCat === "needs_review") {
      if (!isLegacyArchiveCategory(p.category)) return false;
    } else if (filterCat !== "all" && p.category !== filterCat) {
      return false;
    }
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

  const filteredSubscribers = subscribers.filter((s) => {
    if (subStatusFilter !== "all" && s.status !== subStatusFilter) return false;
    if (subSearch.trim()) {
      return s.email.toLowerCase().includes(subSearch.trim().toLowerCase());
    }
    return true;
  });

  const filteredContacts = contactMessages.filter((c) => {
    if (contactStatusFilter !== "all" && c.status !== contactStatusFilter) {
      return false;
    }
    if (contactSearch.trim()) {
      const q = contactSearch.trim().toLowerCase();
      return (
        c.senderName.toLowerCase().includes(q) ||
        c.senderEmail.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const navItems: {
    key: TabKey;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    {
      key: "overview",
      label: "نظرة عامة",
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      key: "publications",
      label: "إدارة المنشورات",
      icon: <FileText className="w-4 h-4" />,
      badge: toArabicDigits(publications.length),
    },
    {
      key: "editor",
      label: editingPubId ? "تعديل منشور" : "كتابة منشور",
      icon: <Plus className="w-4 h-4" />,
    },
    {
      key: "books",
      label: "إدارة الكتب",
      icon: <BookOpen className="w-4 h-4" />,
      badge: toArabicDigits(books.length),
    },
    {
      key: "subscribers",
      label: "المشتركون",
      icon: <Mail className="w-4 h-4" />,
      badge: toArabicDigits(stats.subscribersActive),
    },
    {
      key: "contacts",
      label: "رسائل التواصل",
      icon: <MessageSquare className="w-4 h-4" />,
      badge:
        contactCounts.newCount > 0
          ? toArabicDigits(contactCounts.newCount)
          : undefined,
    },
    {
      key: "notifications",
      label: "سجل الإشعارات",
      icon: <Bell className="w-4 h-4" />,
    },
    {
      key: "profile",
      label: "سيرة المنصة",
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      key: "account",
      label: "الحساب والأمان",
      icon: <KeyRound className="w-4 h-4" />,
    },
  ];

  const selectTab = (key: TabKey) => {
    if (key === "editor" && tab !== "editor") {
      startNewPublication("articles");
      return;
    }
    setTab(key);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF6EF] text-[#282421] flex flex-col">
      {/* Top Admin Accent Bar */}
      <div className="h-[3px] w-full bg-gradient-to-l from-[#76232C] via-[#B89554] to-[#244C3B]" />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#D5BE94] bg-[#FFFDF9]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="قائمة لوحة التحكم"
              className="lg:hidden w-10 h-10 rounded-xl border border-[#D5BE94] bg-[#FAF6EF] flex items-center justify-center text-[#76232C]"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <Link
              href="/"
              className="flex items-center gap-2 text-2xl font-extrabold text-[#76232C] font-reading"
            >
              <span>مجلة مليبار الرقمية</span>
            </Link>
            <span className="hidden sm:inline-block px-3 py-1 rounded-full border border-[#D5BE94] bg-[#EFE2D1]/70 text-xs font-bold text-[#244C3B]">
              لوحة إدارة الأرشيف الخاصة
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#D5BE94] bg-[#FAF6EF] text-xs font-bold text-[#282421] hover:border-[#76232C] hover:text-[#76232C] transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">معاينة الموقع</span>
            </Link>

            <span className="hidden md:inline text-xs text-[#77716A]" dir="ltr">
              {user.email}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-5 z-50 max-w-sm rounded-xl border border-[#B89554] bg-[#282421] text-[#FAF6EF] px-4 py-3 shadow-xl flex items-center gap-2.5 text-xs font-bold animate-editorial"
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* In-Page Safe Confirmation Modal */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#282421]/55 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="max-w-md w-full rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-extrabold text-[#76232C]">
              تأكيد الحذف النهائي
            </h3>
            <p className="text-sm text-[#282421]/85 leading-relaxed">
              هل أنت متأكد من حذف «{confirmTarget.label}»؟ لا يمكن التراجع عن هذه العملية بعد تنفيذها.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-full border border-[#D5BE94] bg-[#FAF6EF] text-xs font-bold text-[#282421]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={executeConfirmedDelete}
                className="px-5 py-2 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820] disabled:opacity-60"
              >
                {deleting ? "جاري الحذف..." : "تأكيد الحذف"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Dashboard Shell with RTL Sidebar */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <aside
          className={`lg:w-64 shrink-0 ${
            sidebarOpen ? "block" : "hidden lg:block"
          }`}
        >
          <div className="sticky top-22 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-3.5 space-y-4 shadow-xs">
            <nav aria-label="أقسام الإدارة" className="space-y-1">
              {navItems.map((item) => {
                const active = tab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectTab(item.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                      active
                        ? "bg-[#76232C] text-[#FAF6EF] shadow-xs"
                        : "text-[#282421] hover:bg-[#EFE2D1]/70 hover:text-[#76232C]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] ${
                          active
                            ? "bg-[#FAF6EF]/20 text-[#FAF6EF]"
                            : "bg-[#EFE2D1] text-[#76523B]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#E3D8C9] px-1 space-y-2 text-[11px] text-[#77716A]">
              <p className="font-bold text-[#244C3B]">حالة البيئة</p>
              <div className="flex items-center justify-between">
                <span>قاعدة البيانات:</span>
                <span className="font-bold text-[#282421]">
                  {infra.databaseProvider === "supabase"
                    ? "Supabase PostgreSQL"
                    : infra.databaseEngine === "postgres"
                      ? "PostgreSQL دائمة"
                      : infra.databaseEngine === "sqlite"
                        ? "SQLite محلية"
                        : "غير مربوطة"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>تخزين الصور:</span>
                <span className="font-bold text-[#282421]">
                  {infra.supabaseStorageConfigured
                    ? "Supabase Storage"
                    : infra.blobConfigured
                      ? "Vercel Blob"
                      : "تخزين محلي"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>خدمة البريد:</span>
                <span className="font-bold text-[#282421]">
                  {infra.emailProviderConfigured
                    ? infra.emailProviderMode === "gmail_smtp"
                      ? "Gmail SMTP مفعّل"
                      : "Resend مفعّل"
                    : "معطّل بأمان"}
                </span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 min-w-0 space-y-6">
          {/* Infrastructure Readiness Warnings (only shown when production items are incomplete) */}
          {(!infra.databaseDurable || !infra.emailProviderConfigured) && (
            <div className="rounded-2xl border border-[#B89554] bg-[#EFE2D1]/65 p-4 flex items-start gap-3 text-xs sm:text-sm text-[#282421]">
              <ShieldAlert className="w-5 h-5 text-[#76232C] mt-0.5 shrink-0" />
              <div className="space-y-1 leading-relaxed">
                {!infra.databaseDurable && (
                  <p>
                    <strong className="text-[#76232C]">تنبيه قاعدة البيانات:</strong>{" "}
                    أضف متغير <code>DATABASE_URL</code> لقاعدة PostgreSQL في إعدادات الخادم لضمان حفظ التعديلات والرسائل بشكل دائم.
                  </p>
                )}
                {!infra.emailProviderConfigured && (
                  <p>
                    <strong className="text-[#244C3B]">حالة البريد الصادر:</strong>{" "}
                    الإرسال التلقائي معطّل بأمان حالياً لحين ضبط <code>EMAIL_ENABLED=true</code> و<code>EMAIL_PROVIDER=resend</code> و<code>RESEND_API_KEY</code> و<code>EMAIL_FROM</code> على الخادم.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* SECTION A: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-6 animate-editorial">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1.5">
                  <span className="text-xs font-medium text-[#77716A]">
                    إجمالي المنشورات
                  </span>
                  <p className="text-3xl font-extrabold text-[#76232C]">
                    {toArabicDigits(stats.totalPubs)}
                  </p>
                  <span className="text-[11px] text-[#77716A] block">
                    المسودات: {toArabicDigits(stats.draftPubs)} • المختارات:{" "}
                    {toArabicDigits(stats.featuredPubs)}
                  </span>
                </div>

                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1.5">
                  <span className="text-xs font-medium text-[#77716A]">
                    المقالات المنشورة
                  </span>
                  <p className="text-3xl font-extrabold text-[#244C3B]">
                    {toArabicDigits(stats.publishedPubs)}
                  </p>
                  <span className="text-[11px] text-[#77716A] block">
                    {publications.some((p) => isLegacyArchiveCategory(p.category))
                      ? `منها ${toArabicDigits(
                          publications.filter((p) =>
                            isLegacyArchiveCategory(p.category)
                          ).length
                        )} بانتظار مراجعة التصنيف`
                      : "موزعة على الأقسام الخمسة المعتمدة"}
                  </span>
                </div>

                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1.5">
                  <span className="text-xs font-medium text-[#77716A]">
                    إجمالي الكتب
                  </span>
                  <p className="text-3xl font-extrabold text-[#76523B]">
                    {toArabicDigits(stats.totalBooks)}
                  </p>
                  <span className="text-[11px] text-[#77716A] block">
                    المنشور في المكتبة: {toArabicDigits(stats.publishedBooks)}
                  </span>
                </div>

                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1.5">
                  <span className="text-xs font-medium text-[#77716A]">
                    إجمالي المشتركين
                  </span>
                  <p className="text-3xl font-extrabold text-[#76232C]">
                    {toArabicDigits(stats.subscribers)}
                  </p>
                  <span className="text-[11px] text-[#77716A] block">
                    نشط: {toArabicDigits(stats.subscribersActive)} • ملغى:{" "}
                    {toArabicDigits(stats.subscribersUnsubscribed)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => startNewPublication("articles")}
                  className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 text-right hover:border-[#76232C] transition-colors space-y-2"
                >
                  <Plus className="w-6 h-6 text-[#76232C]" />
                  <h3 className="text-base font-extrabold">
                    نشر مقال أو بحث جديد
                  </h3>
                  <p className="text-xs text-[#77716A]">
                    أنشئ مادة جديدة مع إرسال إشعار تلقائي للمشتركين عند النشر.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    startNewBook();
                    setTab("books");
                  }}
                  className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 text-right hover:border-[#244C3B] transition-colors space-y-2"
                >
                  <BookOpen className="w-6 h-6 text-[#244C3B]" />
                  <h3 className="text-base font-extrabold">إضافة كتاب جديد</h3>
                  <p className="text-xs text-[#77716A]">
                    أضف غلاف الكتاب وبياناته وفهرس الفصول إلى المكتبة.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setTab("subscribers")}
                  className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 text-right hover:border-[#B89554] transition-colors space-y-2"
                >
                  <Database className="w-6 h-6 text-[#8A6A30]" />
                  <h3 className="text-base font-extrabold">
                    إدارة القائمة البريدية
                  </h3>
                  <p className="text-xs text-[#77716A]">
                    استعرض المشتركين النشطين وصدّر القائمة بصيغة CSV.
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Publications */}
                <section className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E3D8C9]">
                    <h2 className="text-base font-extrabold text-[#282421]">
                      أحدث المنشورات
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("publications")}
                      className="text-xs font-bold text-[#76232C] hover:underline"
                    >
                      عرض الكل
                    </button>
                  </div>
                  <div className="space-y-3">
                    {publications.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/60"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="px-2 py-0.5 rounded bg-[#EFE2D1] font-bold text-[#76232C]">
                              {getCategoryLabel(item.category)}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                item.status === "published"
                                  ? "bg-[#244C3B]/10 text-[#244C3B]"
                                  : "bg-amber-900/10 text-amber-900"
                              }`}
                            >
                              {item.status === "published" ? "منشور" : "مسودة"}
                            </span>
                            <span className="text-[#77716A]">
                              {formatArabicDate(item.publishedAt)}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#282421] truncate font-reading">
                            {item.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => startEditPublication(item)}
                          className="shrink-0 px-3 py-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C]"
                        >
                          تعديل
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Recent Subscriber Activity */}
                <section className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E3D8C9]">
                    <h2 className="text-base font-extrabold text-[#282421]">
                      أحدث نشاطات الاشتراك
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab("subscribers")}
                      className="text-xs font-bold text-[#244C3B] hover:underline"
                    >
                      إدارة المشتركين
                    </button>
                  </div>
                  {subscribers.length === 0 ? (
                    <p className="text-xs text-[#77716A] py-8 text-center">
                      لا يوجد مشتركون مسجلون بعد.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {subscribers.slice(0, 6).map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/60"
                        >
                          <div className="min-w-0">
                            <p
                              className="text-xs sm:text-sm font-bold text-[#282421] truncate"
                              dir="ltr"
                            >
                              {sub.email}
                            </p>
                            <span className="text-[11px] text-[#77716A]">
                              تاريخ الاشتراك:{" "}
                              {formatArabicDate(sub.subscribedAt.slice(0, 10))}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              sub.status === "active"
                                ? "bg-[#244C3B]/10 text-[#244C3B]"
                                : "bg-[#77716A]/15 text-[#77716A]"
                            }`}
                          >
                            {sub.status === "active" ? "نشط" : "ملغى"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* SECTION B: PUBLICATIONS LIST */}
          {tab === "publications" && (
            <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-7 space-y-5 animate-editorial">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-xl font-extrabold text-[#76232C]">
                  إدارة المنشورات والمقالات والبحوث
                </h2>
                <button
                  type="button"
                  onClick={() => startNewPublication("articles")}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820]"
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
                  className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#76232C]"
                />
                <select
                  value={filterCat}
                  onChange={(e) => setFilterCat(e.target.value)}
                  className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#76232C]"
                >
                  <option value="all">كل التصنيفات</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                  {publications.some((p) => isLegacyArchiveCategory(p.category)) && (
                    <option value="needs_review">
                      بانتظار مراجعة التصنيف
                    </option>
                  )}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-[#76232C]"
                >
                  <option value="all">جميع الحالات</option>
                  <option value="published">منشور</option>
                  <option value="draft">مسودة</option>
                </select>
              </div>

              <div className="space-y-3">
                {filteredPublications.length === 0 ? (
                  <p className="text-sm text-[#77716A] py-8 text-center">
                    لا توجد منشورات مطابقة للتصفية الحالية.
                  </p>
                ) : (
                  filteredPublications.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/65 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {item.coverImage.trim() ? (
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            className="w-16 h-14 rounded-lg object-cover border border-[#D5BE94] shrink-0"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="w-16 h-14 rounded-lg border border-[#D5BE94] bg-[#EFE2D1]/70 flex items-center justify-center text-[10px] font-bold text-[#76232C] shrink-0"
                          >
                            بلا غلاف
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded border border-[#D5BE94] bg-[#FFFDF9] font-bold">
                              {getCategoryLabel(item.category)}
                            </span>
                            {isLegacyArchiveCategory(item.category) && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-900 font-bold">
                                يحتاج مراجعة (سابقاً: {getLegacyCategoryAdminLabel(item.category)})
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                item.status === "published"
                                  ? "bg-[#244C3B]/10 text-[#244C3B]"
                                  : "bg-amber-900/10 text-amber-900"
                              }`}
                            >
                              {item.status === "published" ? "منشور" : "مسودة"}
                            </span>
                            <span className="text-[#77716A]">
                              {formatArabicDate(item.publishedAt)}
                            </span>
                            {item.notificationSentAt && (
                              <span className="px-2 py-0.5 rounded bg-[#B89554]/20 text-[#76523B] font-bold">
                                أُرسل إشعار ({toArabicDigits(item.notificationCount ?? 0)})
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#76232C] font-reading truncate">
                            {item.title}
                          </h3>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyPubId === item.id}
                          onClick={() => quickTogglePub(item, "heroFeatured")}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 disabled:opacity-60 ${
                            item.heroFeatured
                              ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
                              : "bg-[#FFFDF9] border-[#D5BE94] text-[#77716A]"
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>افتتاحي</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyPubId === item.id}
                          onClick={() => quickTogglePub(item, "featured")}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 disabled:opacity-60 ${
                            item.featured
                              ? "bg-[#244C3B] border-[#244C3B] text-[#FAF6EF]"
                              : "bg-[#FFFDF9] border-[#D5BE94] text-[#77716A]"
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>مختار</span>
                        </button>

                        <button
                          type="button"
                          disabled={busyPubId === item.id}
                          onClick={() => quickTogglePub(item, "status")}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-xs font-medium hover:border-[#76232C] disabled:opacity-60"
                        >
                          {item.status === "published" ? "إلغاء النشر" : "نشر"}
                        </button>

                        <button
                          type="button"
                          onClick={() => startEditPublication(item)}
                          className="px-3 py-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold inline-flex items-center gap-1 hover:border-[#76232C] hover:text-[#76232C]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>تعديل</span>
                        </button>

                        <button
                          type="button"
                          aria-label={`حذف ${item.title}`}
                          onClick={() =>
                            setConfirmTarget({
                              type: "publication",
                              id: item.id,
                              label: item.title,
                            })
                          }
                          className="p-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF]"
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

          {/* SECTION C: ARTICLE / PUBLICATION EDITOR */}
          {tab === "editor" && (
            <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-8 space-y-6 animate-editorial">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E3D8C9]">
                <h2 className="text-xl font-extrabold text-[#76232C]">
                  {editingPubId ? "تعديل المنشور" : "إنشاء منشور عربي جديد"}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={savingPub}
                    onClick={() => savePublication("draft")}
                    className="px-4 py-2 rounded-full border border-[#D5BE94] bg-[#FAF6EF] text-xs font-bold hover:border-[#282421]"
                  >
                    حفظ كمسودة
                  </button>
                  <button
                    type="button"
                    disabled={savingPub}
                    onClick={() => savePublication("published")}
                    className="px-5 py-2 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820]"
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
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-3 text-base font-bold font-reading focus:outline-none focus:border-[#76232C]"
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
                      placeholder="ملخص تحريري يظهر في البطاقات وفي الإشعار البريدي..."
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm leading-relaxed focus:outline-none focus:border-[#76232C]"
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
                  <div className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF]/70 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold block">صورة الغلاف</label>
                      {pubCover && (
                        <button
                          type="button"
                          onClick={() => setPubCover("")}
                          className="text-[11px] font-bold text-[#76232C] hover:underline"
                        >
                          نشر بلا غلاف
                        </button>
                      )}
                    </div>
                    <div className="overflow-hidden rounded-lg border border-[#D5BE94] aspect-[16/9] bg-[#EFE2D1] flex items-center justify-center">
                      {pubCover ? (
                        <img
                          src={pubCover}
                          alt={pubTitle ? `غلاف ${pubTitle}` : "معاينة غلاف المنشور"}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs text-[#77716A] font-medium">
                          تنسيق طباعي بدون صورة غلاف
                        </span>
                      )}
                    </div>
                    <label className="w-full cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C]">
                      <Upload className="w-3.5 h-3.5 text-[#76232C]" />
                      <span>
                        {uploadingCover ? "جاري رفع الصورة..." : "رفع صورة من الجهاز"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingCover}
                        className="hidden"
                        onChange={async (e) => {
                          const inputEl = e.currentTarget;
                          const file = inputEl.files?.[0];
                          if (!file) return;
                          const url = await uploadImageFile(file);
                          if (url) setPubCover(url);
                          inputEl.value = "";
                        }}
                      />
                    </label>

                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {STARTER_COVERS.map((img) => (
                        <button
                          key={img.src}
                          type="button"
                          title={img.label}
                          aria-label={img.label}
                          onClick={() => setPubCover(img.src)}
                          className={`rounded overflow-hidden border-2 aspect-[16/9] ${
                            pubCover === img.src
                              ? "border-[#76232C]"
                              : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={img.src}
                            alt={img.label}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Metadata & Email Notification Sidebar */}
                  <div className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF]/70 p-4 space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-bold">التصنيف</label>
                      <select
                        value={isValidCategory(pubCategory) ? pubCategory : ""}
                        onChange={(e) => setPubCategory(e.target.value)}
                        required
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs font-medium"
                      >
                        {!isValidCategory(pubCategory) && (
                          <option value="" disabled>
                            اختر التصنيف الجديد (السابق: {getLegacyCategoryAdminLabel(pubCategory)})
                          </option>
                        )}
                        {CATEGORIES.map((c) => (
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
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold">اسم الكاتب</label>
                      <input
                        type="text"
                        value={pubAuthor}
                        onChange={(e) => setPubAuthor(e.target.value)}
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs"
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
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs"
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
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs text-left"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold">
                        ربط بكتاب (اختياري)
                      </label>
                      <select
                        value={pubBookId}
                        onChange={(e) => setPubBookId(e.target.value)}
                        className="w-full rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-3 py-2 text-xs"
                      >
                        <option value="">بدون ربط بكتاب</option>
                        {books.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pt-3 space-y-2.5 border-t border-[#E3D8C9]">
                      <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pubFeatured}
                          onChange={(e) => setPubFeatured(e.target.checked)}
                          className="accent-[#76232C]"
                        />
                        <span>عرض في قسم «المختارات»</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pubHeroFeatured}
                          onChange={(e) => setPubHeroFeatured(e.target.checked)}
                          className="accent-[#76232C]"
                        />
                        <span>تثبيت في شريط العرض الرئيسي</span>
                      </label>

                      {/* Email Notification Checkbox */}
                      <div className="rounded-xl border border-[#244C3B]/25 bg-[#244C3B]/5 p-3 space-y-1">
                        {pubCanNotifyOnPublish ? (
                          <label className="flex items-start gap-2 text-xs font-bold text-[#244C3B] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={pubSendEmail}
                              onChange={(e) =>
                                setPubSendEmail(e.target.checked)
                              }
                              className="mt-0.5 accent-[#244C3B]"
                            />
                            <span>إرسال إشعار بالبريد الإلكتروني للمشتركين</span>
                          </label>
                        ) : (
                          <p className="text-[11px] font-bold text-[#77716A]">
                            تم النشر المسبق: لن تُرسل إشعارات بريدية مكررة عند حفظ التعديلات.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION D: BOOKS MANAGEMENT */}
          {tab === "books" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-editorial">
              <form
                ref={bookFormRef}
                onSubmit={saveBook}
                className="lg:col-span-5 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-6 space-y-4 scroll-mt-24"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#E3D8C9]">
                  <h2 className="text-lg font-extrabold text-[#76232C]">
                    {editingBookId ? "تعديل بيانات الكتاب" : "إضافة كتاب جديد"}
                  </h2>
                  {editingBookId && (
                    <button
                      type="button"
                      onClick={startNewBook}
                      className="text-xs font-bold text-[#244C3B] hover:underline"
                    >
                      + كتاب جديد
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {bookCover ? (
                    <img
                      src={bookCover}
                      alt={bookTitle ? `غلاف كتاب ${bookTitle}` : "معاينة غلاف الكتاب"}
                      className="w-20 h-28 rounded-lg object-contain bg-[#FAF6EF] p-0.5 border border-[#D5BE94]"
                    />
                  ) : (
                    <div className="w-20 h-28 rounded-lg border border-[#D5BE94] bg-[#EFE2D1]/70 flex items-center justify-center text-[10px] font-bold text-[#76232C] text-center p-1">
                      كتاب بلا صورة غلاف
                    </div>
                  )}
                  <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D5BE94] bg-[#FAF6EF] text-xs font-bold hover:border-[#76232C]">
                    <Upload className="w-3.5 h-3.5 text-[#76232C]" />
                    <span>
                      {uploadingCover ? "جاري رفع الغلاف..." : "رفع غلاف الكتاب"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingCover}
                      className="hidden"
                      onChange={async (e) => {
                        const inputEl = e.currentTarget;
                        const file = inputEl.files?.[0];
                        if (!file) return;
                        const url = await uploadImageFile(file);
                        if (url) setBookCover(url);
                        inputEl.value = "";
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
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm font-bold"
                  />
                  <input
                    type="text"
                    required
                    value={bookAuthor}
                    onChange={(e) => setBookAuthor(e.target.value)}
                    placeholder="المؤلف / الإعداد"
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-xs"
                  />
                  <textarea
                    rows={2}
                    required
                    value={bookShort}
                    onChange={(e) => setBookShort(e.target.value)}
                    placeholder="وصف مختصر للكتاب"
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-xs"
                  />
                  <textarea
                    rows={4}
                    value={bookFull}
                    onChange={(e) => setBookFull(e.target.value)}
                    placeholder="التعريف الكامل للكتاب"
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-xs"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={bookYear}
                      onChange={(e) => setBookYear(e.target.value)}
                      placeholder="سنة الإصدار"
                      className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={bookPages}
                      onChange={(e) => setBookPages(e.target.value)}
                      placeholder="عدد الصفحات"
                      className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={bookPublisher}
                      onChange={(e) => setBookPublisher(e.target.value)}
                      placeholder="جهة النشر"
                      className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={bookEdition}
                      onChange={(e) => setBookEdition(e.target.value)}
                      placeholder="الطبعة"
                      className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3 py-2 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={bookIsbn}
                    onChange={(e) => setBookIsbn(e.target.value)}
                    placeholder="التصنيف أو الترقيم (اختياري)"
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-xs"
                  />
                  <textarea
                    rows={3}
                    value={bookToc}
                    onChange={(e) => setBookToc(e.target.value)}
                    placeholder="فهرس المحتويات (كل فصل في سطر)"
                    className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-xs"
                  />
                  <div className="flex items-center justify-between text-xs">
                    <select
                      value={bookStatus}
                      onChange={(e) =>
                        setBookStatus(e.target.value as "published" | "draft")
                      }
                      className="rounded-lg border border-[#D5BE94] bg-[#FAF6EF] px-3 py-1.5"
                    >
                      <option value="published">منشور</option>
                      <option value="draft">مسودة</option>
                    </select>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bookFeatured}
                        onChange={(e) => setBookFeatured(e.target.checked)}
                        className="accent-[#76232C]"
                      />
                      <span>عرض في المختارات</span>
                    </label>
                  </div>

                  {bookStatus === "published" && bookCanNotifyOnPublish && (
                    <label className="flex items-center gap-2 text-xs font-bold text-[#244C3B] rounded-xl border border-[#244C3B]/25 bg-[#244C3B]/5 p-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={bookSendEmail}
                        onChange={(e) => setBookSendEmail(e.target.checked)}
                        className="accent-[#244C3B]"
                      />
                      <span>إرسال إشعار بالبريد الإلكتروني للمشتركين</span>
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={savingBook}
                  className="w-full py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820]"
                >
                  {savingBook
                    ? "جاري الحفظ..."
                    : editingBookId
                      ? "تحديث الكتاب"
                      : "حفظ الكتاب"}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-[#282421]">
                  الكتب المسجلة ({toArabicDigits(books.length)})
                </h2>
                <div className="space-y-3">
                  {books.map((book) => (
                    <div
                      key={book.id}
                      className="rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/65 p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        {book.coverImage.trim() ? (
                          <img
                            src={book.coverImage}
                            alt={book.title}
                            className="w-14 h-20 rounded-lg object-contain bg-[#FAF6EF] p-0.5 border border-[#D5BE94] shrink-0"
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="w-14 h-20 rounded-lg border border-[#D5BE94] bg-[#EFE2D1]/70 flex items-center justify-center text-[10px] font-bold text-[#76232C] text-center shrink-0"
                          >
                            بلا صورة
                          </div>
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 text-[11px]">
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                book.status === "published"
                                  ? "bg-[#244C3B]/10 text-[#244C3B]"
                                  : "bg-amber-900/10 text-amber-900"
                              }`}
                            >
                              {book.status === "published" ? "منشور" : "مسودة"}
                            </span>
                            {book.notificationSentAt && (
                              <span className="px-2 py-0.5 rounded bg-[#B89554]/20 text-[#76523B] font-bold">
                                أُرسل إشعار
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#76232C] font-reading truncate">
                            {book.title}
                          </h3>
                          <p className="text-xs text-[#77716A]">
                            {book.author} • {book.publicationYear}
                          </p>
                          <p className="text-xs text-[#282421]/75 line-clamp-1">
                            {book.shortDescription}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditBook(book)}
                          className="px-3 py-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C]"
                        >
                          تعديل
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف ${book.title}`}
                          onClick={() =>
                            setConfirmTarget({
                              type: "book",
                              id: book.id,
                              label: book.title,
                            })
                          }
                          className="p-1.5 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] text-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF]"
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

          {/* SECTION E: SUBSCRIBERS MANAGEMENT */}
          {tab === "subscribers" && (
            <div className="space-y-6 animate-editorial">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1">
                  <span className="text-xs text-[#77716A]">إجمالي المسجلين</span>
                  <p className="text-2xl font-extrabold text-[#282421]">
                    {toArabicDigits(stats.subscribers)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1">
                  <span className="text-xs text-[#77716A]">المشتركون النشطون</span>
                  <p className="text-2xl font-extrabold text-[#244C3B]">
                    {toArabicDigits(stats.subscribersActive)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 space-y-1">
                  <span className="text-xs text-[#77716A]">الملغى اشتراكهم</span>
                  <p className="text-2xl font-extrabold text-[#76232C]">
                    {toArabicDigits(stats.subscribersUnsubscribed)}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h2 className="text-xl font-extrabold text-[#76232C]">
                    قائمة مشتركي النشرة البريدية
                  </h2>

                  <a
                    href={`/api/admin/subscribers/export?status=${subStatusFilter}`}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#244C3B] text-[#FAF6EF] text-xs font-bold hover:bg-[#19362A] transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>تصدير CSV</span>
                  </a>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1 flex items-center gap-2 rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2">
                    <Search className="w-4 h-4 text-[#76232C] shrink-0" />
                    <input
                      type="search"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="ابحث بالبريد الإلكتروني..."
                      className="w-full bg-transparent text-xs sm:text-sm focus:outline-none"
                    />
                  </div>
                  <select
                    value={subStatusFilter}
                    onChange={(e) =>
                      setSubStatusFilter(
                        e.target.value as "all" | "active" | "unsubscribed"
                      )
                    }
                    className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2 text-xs sm:text-sm"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="active">نشط فقط</option>
                    <option value="unsubscribed">ملغى فقط</option>
                  </select>
                </div>

                {filteredSubscribers.length === 0 ? (
                  <p className="text-sm text-[#77716A] py-10 text-center">
                    لا يوجد مشتركون مطابقون لمعايير البحث الحالية.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-[#D5BE94] text-[#77716A]">
                          <th className="py-3 px-3 font-bold">البريد الإلكتروني</th>
                          <th className="py-3 px-3 font-bold">الحالة</th>
                          <th className="py-3 px-3 font-bold">تاريخ الاشتراك</th>
                          <th className="py-3 px-3 font-bold text-left">إجراء</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E3D8C9]">
                        {filteredSubscribers.map((sub) => (
                          <tr key={sub.id} className="hover:bg-[#FAF6EF]/70">
                            <td className="py-3 px-3 font-bold text-[#282421]" dir="ltr">
                              <div className="text-right">{sub.email}</div>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  sub.status === "active"
                                    ? "bg-[#244C3B]/10 text-[#244C3B]"
                                    : "bg-[#77716A]/15 text-[#77716A]"
                                }`}
                              >
                                {sub.status === "active" ? "نشط" : "ملغى"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[#77716A]">
                              {formatArabicDate(sub.subscribedAt.slice(0, 10))}
                            </td>
                            <td className="py-3 px-3 text-left">
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmTarget({
                                    type: "subscriber",
                                    id: sub.id,
                                    label: sub.email,
                                  })
                                }
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D5BE94] text-xs font-bold text-[#76232C] hover:bg-[#76232C] hover:text-[#FAF6EF] transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SECTION E2: CONTACT MESSAGES / ENQUIRIES */}
          {tab === "contacts" && (
            <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-6 space-y-5 animate-editorial">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E3D8C9]">
                <div>
                  <h2 className="text-xl font-extrabold text-[#76232C]">
                    رسائل واستفسارات الزوار
                  </h2>
                  <p className="text-xs text-[#77716A] mt-1">
                    الإجمالي: {toArabicDigits(contactCounts.total)} • جديدة:{" "}
                    {toArabicDigits(contactCounts.newCount)} • مقروءة:{" "}
                    {toArabicDigits(contactCounts.readCount)} • مؤرشفة:{" "}
                    {toArabicDigits(contactCounts.archivedCount)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { k: "all", label: "الكل" },
                      { k: "new", label: "جديدة" },
                      { k: "read", label: "مقروءة" },
                      { k: "archived", label: "مؤرشفة" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.k}
                      type="button"
                      onClick={() => setContactStatusFilter(item.k)}
                      className={`px-3.5 py-2 rounded-full border text-xs font-bold ${
                        contactStatusFilter === item.k
                          ? "bg-[#76232C] border-[#76232C] text-[#FAF6EF]"
                          : "border-[#D5BE94] bg-[#FAF6EF]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {!isContactTableReady && (
                <div className="rounded-xl border border-[#B89554] bg-[#EFE2D1]/60 p-4 text-xs sm:text-sm text-[#76232C] font-medium">
                  جدول <code>contact_messages</code> بانتظار اعتماد وتنفيذ الترحيل على قاعدة البيانات المستضافة. بمجرد تفعيله ستظهر جميع رسائل صفحة التواصل هنا.
                </div>
              )}

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#76232C] absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="ابحث باسم المرسل أو البريد أو الموضوع..."
                  className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] pr-9 pl-4 py-2 text-xs sm:text-sm"
                />
              </div>

              {filteredContacts.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#77716A]">
                  لا توجد رسائل مطابقة حالياً.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredContacts.map((msg) => (
                    <div
                      key={msg.id}
                      className="rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/50 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                msg.status === "new"
                                  ? "bg-[#76232C] text-[#FAF6EF]"
                                  : msg.status === "read"
                                    ? "bg-[#244C3B]/15 text-[#244C3B]"
                                    : "bg-[#E3D8C9] text-[#5E5750]"
                              }`}
                            >
                              {msg.status === "new"
                                ? "جديدة"
                                : msg.status === "read"
                                  ? "مقروءة"
                                  : "مؤرشفة"}
                            </span>
                            <span className="font-bold text-sm text-[#282421]">
                              {msg.senderName}
                            </span>
                            <a
                              href={`mailto:${msg.senderEmail}`}
                              dir="ltr"
                              className="text-xs font-medium text-[#76232C] hover:underline"
                            >
                              {msg.senderEmail}
                            </a>
                          </div>
                          {msg.subject && (
                            <p className="text-xs sm:text-sm font-bold text-[#76523B]">
                              الموضوع: {msg.subject}
                            </p>
                          )}
                        </div>

                        <span className="text-[11px] text-[#77716A]">
                          {formatArabicDate(msg.createdAt.slice(0, 10))}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-[#282421] leading-relaxed whitespace-pre-line bg-[#FFFDF9] border border-[#E3D8C9] rounded-lg p-3">
                        {msg.message}
                      </p>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {msg.status !== "read" && (
                          <button
                            type="button"
                            disabled={busyContactId === msg.id}
                            onClick={() => updateContactStatus(msg.id, "read")}
                            className="px-3 py-1.5 rounded-full border border-[#244C3B]/35 bg-[#244C3B]/10 text-[#244C3B] text-xs font-bold hover:bg-[#244C3B] hover:text-[#FAF6EF] transition-colors"
                          >
                            تمييز كمقروءة
                          </button>
                        )}
                        {msg.status !== "archived" && (
                          <button
                            type="button"
                            disabled={busyContactId === msg.id}
                            onClick={() =>
                              updateContactStatus(msg.id, "archived")
                            }
                            className="px-3 py-1.5 rounded-full border border-[#D5BE94] bg-[#FFFDF9] text-[#5E5750] text-xs font-bold hover:border-[#76232C]"
                          >
                            أرشفة
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmTarget({
                              type: "contact",
                              id: msg.id,
                              label: `رسالة ${msg.senderName}`,
                            })
                          }
                          className="p-2 rounded-lg text-[#76232C] hover:bg-[#76232C]/10"
                          title="حذف الرسالة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION F: NOTIFICATION HISTORY */}
          {tab === "notifications" && (
            <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-7 space-y-5 animate-editorial">
              <div className="pb-3 border-b border-[#E3D8C9] space-y-1">
                <h2 className="text-xl font-extrabold text-[#76232C]">
                  سجل الإشعارات البريدية التلقائية
                </h2>
                <p className="text-xs sm:text-sm text-[#77716A]">
                  سجل حملات الإرسال المربوطة بالمنشورات والكتب الجديدة وحالة التسليم.
                </p>
              </div>

              {campaigns.length === 0 ? (
                <p className="text-sm text-[#77716A] py-10 text-center">
                  لم تُسجل أي حملات إشعار بريدية حتى الآن.
                </p>
              ) : (
                <div className="space-y-3">
                  {campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="rounded-xl border border-[#E3D8C9] bg-[#FAF6EF]/65 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="px-2 py-0.5 rounded bg-[#EFE2D1] font-bold text-[#76523B]">
                            {camp.category === "books"
                              ? "المؤلفات"
                              : getCategoryLabel(camp.category)}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              camp.status === "sent"
                                ? "bg-[#244C3B]/10 text-[#244C3B]"
                                : camp.status === "skipped"
                                  ? "bg-[#B89554]/20 text-[#76523B]"
                                  : "bg-[#76232C]/10 text-[#76232C]"
                            }`}
                          >
                            {camp.status === "sent"
                              ? "مُرسل"
                              : camp.status === "partial"
                                ? "إرسال جزئي"
                                : camp.status === "skipped"
                                  ? "متجاوز"
                                  : "تعذر الإرسال"}
                          </span>
                          <span className="text-[#77716A]">
                            {formatArabicDate(camp.createdAt.slice(0, 10))}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#282421] font-reading truncate">
                          {camp.itemTitle}
                        </h3>
                        {camp.errorSummary && (
                          <p className="text-xs text-[#76232C]">
                            {camp.errorSummary}
                          </p>
                        )}
                      </div>

                      <div className="text-xs text-[#77716A] shrink-0 space-y-0.5 text-right sm:text-left">
                        <p>
                          المستهدفون: {toArabicDigits(camp.totalRecipients)}
                        </p>
                        <p className="text-[#244C3B] font-bold">
                          ناجح: {toArabicDigits(camp.sentCount)} • فشل:{" "}
                          {toArabicDigits(camp.failedCount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECTION G: PLATFORM / SCHOLAR PROFILE */}
          {tab === "profile" && (
            <form
              onSubmit={saveProfile}
              className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-5 sm:p-8 space-y-6 animate-editorial"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E3D8C9]">
                <h2 className="text-xl font-extrabold text-[#76232C]">
                  تحديث التعريف بالموقع ورسالته
                </h2>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820]"
                >
                  {savingProfile ? "جاري الحفظ..." : "حفظ التغييرات"}
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-4 space-y-4">
                  <div className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF]/70 p-4 space-y-3 text-center">
                    <img
                      src={
                        !profile.portraitUrl ||
                        profile.portraitUrl.includes("usthad-portrait")
                          ? "/images/editorial/about-sanctuary.jpg"
                          : profile.portraitUrl
                      }
                      alt={profile.name}
                      className="w-full aspect-[16/9] rounded-xl object-cover mx-auto border border-[#D5BE94]"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold hover:border-[#76232C]">
                      <Upload className="w-3.5 h-3.5 text-[#76232C]" />
                      <span>
                        {uploadingCover ? "جاري رفع الصورة..." : "تغيير الصورة التراثية"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingCover}
                        className="hidden"
                        onChange={async (e) => {
                          const inputEl = e.currentTarget;
                          const file = inputEl.files?.[0];
                          if (!file) return;
                          const url = await uploadImageFile(file);
                          if (url) setProfile({ ...profile, portraitUrl: url });
                          inputEl.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="lg:col-span-8 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold">اسم المنصة</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) =>
                          setProfile({ ...profile, name: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold">الوصف المختصر</label>
                      <input
                        type="text"
                        value={profile.title}
                        onChange={(e) =>
                          setProfile({ ...profile, title: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">الشعار التعريفي</label>
                    <input
                      type="text"
                      value={profile.tagline}
                      onChange={(e) =>
                        setProfile({ ...profile, tagline: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">
                      البريد الإلكتروني الرسمي للتواصل
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={profile.contactEmail}
                      onChange={(e) =>
                        setProfile({ ...profile, contactEmail: e.target.value })
                      }
                      placeholder="malabardigitalmagazine@gmail.com"
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm text-left"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">نبذة التعريف</label>
                    <textarea
                      rows={3}
                      value={profile.shortBio}
                      onChange={(e) =>
                        setProfile({ ...profile, shortBio: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">رسالتنا</label>
                    <textarea
                      rows={3}
                      value={profile.education}
                      onChange={(e) =>
                        setProfile({ ...profile, education: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">هدفنا</label>
                    <textarea
                      rows={3}
                      value={profile.literaryContributions}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          literaryContributions: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold">رؤيتنا</label>
                    <textarea
                      rows={3}
                      value={profile.intellectualJourney}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          intellectualJourney: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed"
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#E3D8C9]">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold">المحطات</label>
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
                        className="text-xs font-bold text-[#76232C]"
                      >
                        + إضافة محطة
                      </button>
                    </div>

                    {profile.milestones.map((m: ScholarMilestone, idx: number) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#D5BE94] bg-[#FAF6EF]/70 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2"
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
                          className="sm:col-span-3 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-2.5 py-1.5 text-xs"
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
                          className="sm:col-span-8 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const next = profile.milestones.filter(
                              (_, i) => i !== idx
                            );
                            setProfile({ ...profile, milestones: next });
                          }}
                          className="sm:col-span-1 text-[#76232C] text-xs font-bold"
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
                          className="sm:col-span-12 rounded-lg border border-[#D5BE94] bg-[#FFFDF9] px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* SECTION H: ACCOUNT SECURITY */}
          {tab === "account" && (
            <form
              onSubmit={handlePasswordChange}
              className="max-w-lg rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-8 space-y-4 animate-editorial"
            >
              <h2 className="text-lg font-extrabold text-[#76232C]">
                تغيير كلمة مرور المشرف
              </h2>
              <div className="space-y-1">
                <label className="text-xs font-bold">كلمة المرور الحالية</label>
                <input
                  type="password"
                  required
                  dir="ltr"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm text-left"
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
                  className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm text-left"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold">
                  تأكيد كلمة المرور الجديدة
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  dir="ltr"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm text-left"
                />
              </div>
              <button
                type="submit"
                disabled={savingPass}
                className="px-6 py-2.5 rounded-full bg-[#76232C] text-[#FAF6EF] text-xs font-bold hover:bg-[#5C1820]"
              >
                {savingPass ? "جاري التحديث..." : "تحديث كلمة المرور"}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
