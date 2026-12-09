"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ArrowRight } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "بيانات الدخول غير صحيحة.");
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
    <div className="min-h-screen bg-[#F8EBDD] text-[#24211E] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="text-4xl font-extrabold text-[#B51F28] font-reading"
          >
            الإرشاد
          </Link>
          <p className="text-sm text-[#6A5F55]">
            بوابة إدارة الأرشيف والمحتوى العلمي والأدبي
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-8 shadow-[0_8px_28px_rgba(36,33,30,0.06)] space-y-5"
        >
          <div className="flex items-center gap-2.5 pb-4 border-b border-[#D9C9B5]">
            <div className="w-9 h-9 rounded-xl bg-[#B51F28]/10 text-[#B51F28] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#24211E]">
                تسجيل دخول الإدارة
              </h1>
              <p className="text-xs text-[#6A5F55]">
                أدخل بيانات حساب المشرف للمتابعة
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-bold text-[#24211E]"
              >
                البريد الإلكتروني
              </label>
              <input
                id="email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@alirshad.org"
                className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-2.5 text-sm text-left text-[#24211E] focus:outline-none focus:border-[#B51F28]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-bold text-[#24211E]"
              >
                كلمة المرور
              </label>
              <input
                id="password"
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-2.5 text-sm text-left text-[#24211E] focus:outline-none focus:border-[#B51F28]"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-[#B51F28]/30 bg-[#B51F28]/10 px-4 py-2.5 text-xs font-bold text-[#B51F28]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#B51F28] text-[#F8EBDD] text-sm font-bold hover:bg-[#96171F] transition-colors disabled:opacity-60"
          >
            {loading ? "جاري التحقق..." : "دخول إلى لوحة الإدارة"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6A5F55] hover:text-[#B51F28] transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة إلى الواجهة الرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
