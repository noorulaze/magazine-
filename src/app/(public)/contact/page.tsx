import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Mail, ArrowLeft } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import {
  OFFICIAL_CONTACT_EMAIL,
  resolvePublicContactEmail,
} from "@/lib/constants";
import { getCachedScholarProfile } from "@/lib/public-cache";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description:
    "تواصل مع هيئة تحرير مجلة مليبار الرقمية للاستفسارات العلمية والأدبية والمراسلات الرسمية.",
  alternates: {
    canonical: "/contact",
  },
};

export default async function ContactPage() {
  const profile = await getCachedScholarProfile().catch(() => null);
  const contactEmail = resolvePublicContactEmail(
    profile?.contactEmail || OFFICIAL_CONTACT_EMAIL
  );

  return (
    <div className="max-w-6xl mx-auto py-3 sm:py-6 lg:py-8">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Info Panel */}
        <section
          aria-labelledby="contact-heading"
          className="order-1 md:order-2 md:col-span-5 rounded-2xl border border-[#D5BE94]/80 bg-[#EFE2D1]/50 p-6 sm:p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4 sm:space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#76232C]">
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full bg-[#B89554]"
              />
              <span>المراسلات والاستفسارات</span>
            </div>

            <div className="space-y-2.5">
              <h1
                id="contact-heading"
                className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-[#76232C] leading-[1.32] font-reading"
              >
                تواصل معنا
              </h1>
              <div
                aria-hidden="true"
                className="h-[2px] w-14 bg-[#B89554]/80 rounded-full"
              />
            </div>

            <p className="text-sm sm:text-base text-[#282421]/90 leading-[1.9] font-reading">
              يسعد فريق مجلة مليبار الرقمية باستقبال استفسارات الباحثين والقراء،
              والملاحظات التحريرية، ومقترحات النشر والتوثيق الأدبي والفكري.
            </p>

            <div className="rounded-xl border border-[#D5BE94] bg-[#FFFDF9]/90 p-4 space-y-2">
              <span className="block text-xs font-bold text-[#76523B]">
                البريد الإلكتروني الرسمي
              </span>
              <a
                href={`mailto:${contactEmail}`}
                dir="ltr"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-[#76232C] hover:text-[#244C3B] transition-colors break-all"
              >
                <Mail className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{contactEmail}</span>
              </a>
            </div>
          </div>

          <div className="pt-4 border-t border-[#D5BE94]/70 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#5E5750] font-reading">
            <span>ترغب في متابعة أحدث الإصدارات؟</span>
            <Link
              href="/subscribe"
              className="inline-flex items-center gap-1 font-bold text-[#76232C] hover:underline"
            >
              <span>اشترك في النشرة</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Form Panel */}
        <section
          aria-labelledby="contact-form-heading"
          className="order-2 md:order-1 md:col-span-7 rounded-2xl border border-[#D5BE94] bg-[#FFFDF9] p-6 sm:p-8 shadow-[0_10px_28px_rgba(40,36,33,0.05)]"
        >
          <div className="space-y-1.5 pb-5 mb-5 border-b border-[#E3D8C9]">
            <h2
              id="contact-form-heading"
              className="text-lg sm:text-xl font-extrabold text-[#282421] font-reading"
            >
              إرسال رسالة أو استفسار
            </h2>
            <p className="text-xs text-[#77716A]">
              تُحفظ رسالتك بأمان ليراجعها المشرف على تحرير مجلة مليبار الرقمية.
            </p>
          </div>

          <ContactForm />
        </section>
      </div>
    </div>
  );
}
