"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, ArrowLeft, CheckCircle2, AlertCircle } from "lucide-react";

export function SubscribeForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const trimmed = email.trim();

    if (!trimmed) {
      setStatus({
        type: "error",
        text: "يرجى إدخال عنوان بريدك الإلكتروني.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      const data = await res.json().catch(() => ({}));

      if (data?.redirect) {
        router.push(data.redirect);
        return;
      }

      if (!res.ok) {
        setStatus({
          type: "error",
          text: data?.error || "تعذر إتمام الاشتراك، يرجى المحاولة لاحقاً.",
        });
        return;
      }

      setStatus({
        type: "success",
        text:
          data?.message || "تم تسجيل اشتراكك في نشرة الإرشاد البريدية بنجاح.",
      });
      setEmail("");
    } catch {
      setStatus({
        type: "error",
        text: "تعذر الاتصال بالخادم، يرجى المحاولة لاحقاً.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="space-y-2">
          <label
            htmlFor="subscriber-email"
            className="block text-xs sm:text-sm font-bold text-[#282421]"
          >
            البريد الإلكتروني
          </label>
          <div className="relative flex items-center rounded-xl border border-[#D5BE94] bg-[#FAF6EF] focus-within:border-[#76232C] focus-within:ring-2 focus-within:ring-[#76232C]/20 transition-all">
            <Mail
              aria-hidden="true"
              className="w-4 h-4 text-[#76232C] mr-4 shrink-0"
            />
            <input
              id="subscriber-email"
              name="email"
              type="text"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status) setStatus(null);
              }}
              placeholder="name@example.com"
              className="w-full bg-transparent px-3.5 py-3.5 text-sm sm:text-base text-left text-[#282421] placeholder:text-[#77716A]/65 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] px-6 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm sm:text-base font-bold hover:bg-[#5C1820] ring-2 ring-[#B89554]/45 shadow-[0_10px_22px_rgba(118,35,44,0.22)] transition-all duration-200 hover:-translate-y-0.5 inline-flex items-center justify-center gap-2 disabled:opacity-60 disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
        >
          <span>{loading ? "جاري التسجيل..." : "اشترك الآن"}</span>
          <ArrowLeft className="w-4 h-4" />
        </button>
      </form>

      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-start gap-2.5 leading-relaxed ${
            status.type === "success"
              ? "border-[#244C3B]/35 bg-[#244C3B]/8 text-[#244C3B]"
              : "border-[#76232C]/35 bg-[#76232C]/8 text-[#76232C]"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          )}
          <div className="space-y-1">
            <p className="font-bold">{status.text}</p>
            {status.type === "success" && (
              <p className="text-xs text-[#244C3B]/85">
                ستصلك رسالة تلقائية عند نشر كل مقال أو بحث أو كتاب جديد.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-[#E3D8C9] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#77716A]">
        <span>نحترم خصوصيتك ولن نشارك بريدك مع أي جهة خارجية.</span>
        <Link
          href="/unsubscribe"
          className="font-bold text-[#76232C] hover:underline shrink-0"
        >
          إلغاء الاشتراك
        </Link>
      </div>
    </div>
  );
}
