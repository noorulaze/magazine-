"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";

const CLIENT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface SubscriptionResponse {
  ok?: boolean;
  message?: string;
  error?: string;
  redirect?: string;
}

/**
 * Clean Phase 5 backend integration point for public subscriptions.
 * Never fakes success if the database/backend is unavailable.
 */
async function submitSubscription(email: string): Promise<
  | { kind: "redirect"; to: string }
  | { kind: "success"; text: string }
  | { kind: "error"; text: string }
> {
  const res = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });

  const data: SubscriptionResponse = await res.json().catch(() => ({}));

  if (data.redirect) {
    return { kind: "redirect", to: data.redirect };
  }

  if (!res.ok) {
    return {
      kind: "error",
      text:
        data.error ||
        (res.status === 503
          ? "خدمة الاشتراك غير متصلة بقاعدة البيانات حالياً، يرجى المحاولة لاحقاً."
          : "تعذر إتمام الاشتراك، يرجى المحاولة لاحقاً."),
    };
  }

  return {
    kind: "success",
    text: data.message || "تم تسجيل اشتراكك في مجلة مليبار الرقمية بنجاح.",
  };
}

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
        text: "يرجى إدخال بريدك الإلكتروني.",
      });
      return;
    }

    // Validate email format client-side while preserving the admin navigation shortcut.
    if (trimmed !== "admin123") {
      if (
        !CLIENT_EMAIL_RE.test(trimmed) ||
        /^[=+\-@|]/.test(trimmed) ||
        trimmed.includes("|")
      ) {
        setStatus({
          type: "error",
          text: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
        });
        return;
      }
    }

    setLoading(true);
    try {
      const outcome = await submitSubscription(trimmed);
      if (outcome.kind === "redirect") {
        router.push(outcome.to);
        return;
      }
      if (outcome.kind === "error") {
        setStatus({ type: "error", text: outcome.text });
        return;
      }
      setStatus({ type: "success", text: outcome.text });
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
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <input
          id="subscriber-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-label="أدخل بريدك الإلكتروني"
          dir={email.trim() ? "ltr" : "rtl"}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status) setStatus(null);
          }}
          placeholder="أدخل بريدك الإلكتروني"
          className={`w-full min-h-[48px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-4 py-3 text-base text-[#282421] placeholder:text-[#77716A] focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/20 transition-colors ${
            email.trim() ? "text-left" : "text-right placeholder:text-right"
          }`}
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] px-6 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm sm:text-base font-bold hover:bg-[#5C1820] border border-[#B89554]/60 shadow-[0_8px_20px_rgba(118,35,44,0.18)] transition-[background-color,transform] duration-150 active:scale-[0.99] inline-flex items-center justify-center disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
        >
          {loading ? "جاري الإرسال..." : "اشتراك"}
        </button>
      </form>

      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 leading-relaxed ${
            status.type === "success"
              ? "border-[#244C3B]/35 bg-[#244C3B]/8 text-[#244C3B]"
              : "border-[#76232C]/35 bg-[#76232C]/8 text-[#76232C]"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span className="font-bold">{status.text}</span>
        </div>
      )}
    </div>
  );
}
