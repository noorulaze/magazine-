"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, MailX, ArrowRight } from "lucide-react";

export function UnsubscribeClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(Boolean(token));
  const [result, setResult] = useState<{
    type: "success" | "error";
    text: string;
    maskedEmail?: string;
  } | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;

    async function processTokenUnsubscribe() {
      setLoading(true);
      try {
        const res = await fetch("/api/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          setResult({
            type: "error",
            text: data?.error || "رابط إلغاء الاشتراك غير صالح.",
          });
        } else {
          setResult({
            type: "success",
            text:
              data?.message ||
              "تم إلغاء اشتراكك في نشرة مجلة مليبار الرقمية البريدية بنجاح.",
            maskedEmail: data?.maskedEmail,
          });
        }
      } catch {
        if (!active) return;
        setResult({
          type: "error",
          text: "تعذر تنفيذ طلب إلغاء الاشتراك حالياً.",
        });
      } finally {
        if (active) setLoading(false);
      }
    }

    processTokenUnsubscribe();
    return () => {
      active = false;
    };
  }, [token]);

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setResult({
        type: "error",
        text: "يرجى إدخال البريد الإلكتروني المراد إلغاء اشتراكه.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult({
          type: "error",
          text: data?.error || "تعذر إتمام الطلب.",
        });
      } else {
        setResult({
          type: "success",
          text:
            data?.message ||
            "تم تنفيذ طلب إلغاء الاشتراك بنجاح.",
        });
        setEmail("");
      }
    } catch {
      setResult({
        type: "error",
        text: "تعذر الاتصال بالخادم، يرجى المحاولة لاحقاً.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex items-center gap-3 pb-4 border-b border-[#E3D8C9]">
        <div className="w-10 h-10 rounded-full bg-[#76232C]/10 text-[#76232C] flex items-center justify-center shrink-0">
          <MailX className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#76232C] font-reading">
            إلغاء الاشتراك من النشرة البريدية
          </h1>
          <p className="text-xs sm:text-sm text-[#77716A]">
            يمكنك إيقاف استلام إشعارات البريد الإلكتروني في أي وقت.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-6 text-center text-sm text-[#77716A]">
          جاري معالجة طلب إلغاء الاشتراك...
        </div>
      ) : result ? (
        <div
          className={`rounded-xl border p-4 flex items-start gap-3 text-sm ${
            result.type === "success"
              ? "border-[#244C3B]/30 bg-[#244C3B]/8 text-[#244C3B]"
              : "border-[#76232C]/30 bg-[#76232C]/8 text-[#76232C]"
          }`}
        >
          {result.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
          )}
          <div className="space-y-1.5">
            <p className="font-bold">{result.text}</p>
            {result.maskedEmail && (
              <p className="text-xs opacity-85" dir="ltr">
                {result.maskedEmail}
              </p>
            )}
          </div>
        </div>
      ) : null}

      {!token && (
        <form onSubmit={handleManualSubmit} noValidate className="space-y-3">
          <label
            htmlFor="unsubscribe-email"
            className="block text-xs sm:text-sm font-bold text-[#282421]"
          >
            أدخل بريدك الإلكتروني
          </label>
          <input
            id="unsubscribe-email"
            type="text"
            inputMode="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-3 text-base md:text-sm text-left focus:outline-none focus:border-[#76232C]"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] transition-colors disabled:opacity-60"
          >
            تأكيد إلغاء الاشتراك
          </button>
        </form>
      )}

      <div className="pt-3 border-t border-[#E3D8C9] flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[#77716A] hover:text-[#76232C]"
        >
          <ArrowRight className="w-3.5 h-3.5" />
          <span>العودة إلى الرئيسية</span>
        </Link>
        <Link href="/subscribe" className="text-[#244C3B] hover:underline">
          الانتقال إلى صفحة الاشتراك ←
        </Link>
      </div>
    </div>
  );
}
