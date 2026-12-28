"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight, BookOpen, AlertCircle, Info } from "lucide-react";

interface AdminLoginFormProps {
  previewUnavailable?: boolean;
}

export function AdminLoginForm({
  previewUnavailable = false,
}: AdminLoginFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (previewUnavailable) return;

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "بيانات الدخول غير صحيحة.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("حدث خطأ أثناء الاتصال بالخادم.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6EF] text-[#282421] editorial-lattice flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6 animate-editorial">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-4xl font-extrabold text-[#76232C] font-reading"
          >
            <span className="w-9 h-9 rounded-lg bg-[#76232C]/10 border border-[#D5BE94] flex items-center justify-center text-[#76232C]">
              <BookOpen className="w-5 h-5" />
            </span>
            <span>مجلة مليبار الرقمية</span>
          </Link>
          <p className="text-sm text-[#77716A]">
            بوابة إدارة الأرشيف والمحتوى والنشرة البريدية
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-8 shadow-[0_14px_34px_rgba(40,36,33,0.08)] space-y-5"
        >
          <div className="flex items-center gap-3 pb-4 border-b border-[#E3D8C9]">
            <div className="w-10 h-10 rounded-xl bg-[#76232C]/10 text-[#76232C] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#282421]">
                التحقق من صلاحية الإدارة
              </h1>
              <p className="text-xs text-[#77716A]">
                {previewUnavailable
                  ? "الدخول الإداري معطّل مؤقتاً في بيئة المعاينة الحالية"
                  : "أدخل اسم المستخدم وكلمة المرور للوصول إلى لوحة التحكم"}
              </p>
            </div>
          </div>

          {previewUnavailable && (
            <div
              role="status"
              className="rounded-xl border border-[#B89554]/55 bg-[#EFE2D1]/60 px-4 py-3.5 text-right text-[#282421] flex items-start gap-2.5"
            >
              <Info className="w-4 h-4 text-[#76232C] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-xs font-extrabold text-[#76232C]">
                  لوحة الإدارة غير متاحة مؤقتاً في بيئة المعاينة هذه.
                </p>
                <p className="text-xs leading-relaxed text-[#5C441E]">
                  تم تعطيل تسجيل الدخول والعمليات الإدارية مؤقتاً أثناء فترة
                  المعاينة. يمكنك مواصلة تصفح المحتوى العام للمجلة.
                </p>
              </div>
            </div>
          )}

          <fieldset
            disabled={previewUnavailable}
            className="space-y-4 disabled:opacity-60"
          >
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-bold text-[#282421]"
              >
                البريد الإلكتروني أو اسم المستخدم
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required={!previewUnavailable}
                dir="ltr"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="malabardigitalmagazine@gmail.com"
                className="w-full min-h-[46px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm text-left text-[#282421] placeholder:text-left placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15 disabled:cursor-not-allowed"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-bold text-[#282421]"
              >
                كلمة المرور
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required={!previewUnavailable}
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[46px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-2.5 text-sm text-left text-[#282421] focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15 disabled:cursor-not-allowed"
              />
            </div>
          </fieldset>

          {!previewUnavailable && error && (
            <div
              role="alert"
              className="rounded-xl border border-[#76232C]/35 bg-[#76232C]/8 px-4 py-3 text-xs font-bold text-[#76232C] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={previewUnavailable || loading}
            className="w-full min-h-[46px] py-3 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] ring-2 ring-[#B89554]/40 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-[#76232C]"
          >
            {previewUnavailable
              ? "الدخول غير متاح في بيئة المعاينة"
              : loading
                ? "جاري التحقق..."
                : "دخول إلى لوحة الإدارة"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className={
              previewUnavailable
                ? "inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-full border border-[#D5BE94] bg-[#FFFDF9] text-xs font-bold text-[#76232C] hover:bg-[#EFE2D1]/60 transition-colors"
                : "inline-flex items-center gap-1.5 text-xs font-bold text-[#77716A] hover:text-[#76232C] transition-colors"
            }
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة إلى الواجهة الرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
