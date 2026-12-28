"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Send } from "lucide-react";

const CLIENT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setStatus({
        type: "error",
        text: "يرجى كتابة الاسم الكامل (حرفين على الأقل).",
      });
      return;
    }

    if (
      !CLIENT_EMAIL_RE.test(trimmedEmail) ||
      /^[=+\-@|]/.test(trimmedEmail) ||
      trimmedEmail.includes("|")
    ) {
      setStatus({
        type: "error",
        text: "يرجى إدخال عنوان بريد إلكتروني صحيح.",
      });
      return;
    }

    if (trimmedMessage.length < 10) {
      setStatus({
        type: "error",
        text: "يرجى كتابة نص الرسالة بشكل واضح (١٠ أحرف على الأقل).",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMessage,
          website,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setStatus({
          type: "error",
          text: data?.error || "تعذر إرسال الرسالة حالياً، يرجى المحاولة لاحقاً.",
        });
      } else {
        setStatus({
          type: "success",
          text:
            data?.message ||
            "تم استلام رسالتك وحفظها بنجاح. سيطّلع عليها فريق مجلة مليبار الرقمية.",
        });
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
        setWebsite("");
      }
    } catch {
      setStatus({
        type: "error",
        text: "حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة مرة أخرى.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">الموقع الإلكتروني</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1">
          <label
            htmlFor="contact-name"
            className="block text-xs font-bold text-[#282421]"
          >
            الاسم الكامل
          </label>
          <input
            id="contact-name"
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="أدخل اسمك الكامل"
            className="w-full min-h-[44px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-sm text-[#282421] placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="contact-email"
            className="block text-xs font-bold text-[#282421]"
          >
            البريد الإلكتروني
          </label>
          <input
            id="contact-email"
            type="email"
            required
            dir="ltr"
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full min-h-[44px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-sm text-left text-[#282421] placeholder:text-[#77716A]/70 focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label
          htmlFor="contact-subject"
          className="block text-xs font-bold text-[#282421]"
        >
          موضوع الرسالة <span className="font-normal text-[#77716A]">(اختياري)</span>
        </label>
        <input
          id="contact-subject"
          type="text"
          maxLength={180}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="مثال: استفسار تحريري، تصويب نصي، اقتراح بحث..."
          className="w-full min-h-[44px] rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2 text-sm text-[#282421] placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15"
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="contact-message"
          className="block text-xs font-bold text-[#282421]"
        >
          نص الرسالة
        </label>
        <textarea
          id="contact-message"
          required
          rows={5}
          maxLength={4000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="اكتب استفسارك أو رسالتك هنا..."
          className="w-full rounded-xl border border-[#D5BE94] bg-[#FAF6EF] px-3.5 py-2.5 text-sm leading-relaxed text-[#282421] placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#76232C] focus:ring-2 focus:ring-[#76232C]/15"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full min-h-[48px] px-7 rounded-full bg-[#76232C] text-[#FAF6EF] text-sm font-bold hover:bg-[#5C1820] ring-2 ring-[#B89554]/40 shadow-[0_8px_18px_rgba(118,35,44,0.18)] transition-[background-color,box-shadow] duration-150 disabled:opacity-60 cursor-pointer inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76232C]"
      >
        <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{loading ? "جاري إرسال الرسالة..." : "إرسال الرسالة"}</span>
      </button>

      {status && (
        <div
          role={status.type === "error" ? "alert" : "status"}
          className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs sm:text-sm font-medium leading-relaxed ${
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
          <span>{status.text}</span>
        </div>
      )}
    </form>
  );
}
