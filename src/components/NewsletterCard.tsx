"use client";

import React, { useState } from "react";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";

export function NewsletterCard() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "تعذر إتمام الاشتراك.");
        return;
      }
      setStatus("success");
      setMessage(data.message || "تم الاشتراك بنجاح.");
      setName("");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("حدث خطأ في الاتصال.");
    }
  }

  return (
    <section className="rounded-2xl border border-[#D9C9B5] bg-[#FBF3EA] p-6 sm:p-9">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#B51F28]">
            <Mail className="w-4 h-4" />
            <span>النشرة البريدية للأرشيف</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#24211E] leading-tight">
            لا تفوّت جديد الإرشاد.
            <br />
            <span className="text-[#B51F28]">انضم إلى قائمة القراء.</span>
          </h2>
          <p className="text-sm text-[#6A5F55] leading-relaxed">
            خطاب فكري رصين في الأدب والبحث والتراث، يصلك مع صدور كل ملف جديد.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="الاسم الكامل"
              className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-3 text-sm text-[#24211E] placeholder:text-[#8E8174] focus:outline-none focus:border-[#B51F28]"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="البريد الإلكتروني"
              className="w-full rounded-xl border border-[#D9C9B5] bg-[#F8EBDD] px-4 py-3 text-sm text-[#24211E] placeholder:text-[#8E8174] focus:outline-none focus:border-[#B51F28]"
            />
          </div>
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#24211E] text-[#F8EBDD] text-sm font-bold hover:bg-[#B51F28] transition-colors disabled:opacity-60"
          >
            <span>{status === "loading" ? "جاري التسجيل..." : "اشترك الآن"}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>

          {message && (
            <div
              className={`flex items-center gap-2 text-xs font-medium pt-1 ${
                status === "success" ? "text-emerald-800" : "text-[#B51F28]"
              }`}
            >
              {status === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>{message}</span>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}
