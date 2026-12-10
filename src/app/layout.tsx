import type { Metadata } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const notoNaskhArabic = localFont({
  variable: "--font-naskh-arabic",
  display: "swap",
  src: [
    {
      path: "../../node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
});

const notoSansArabic = localFont({
  variable: "--font-sans-arabic",
  display: "swap",
  src: [
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-300-normal.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-800-normal.woff2",
      weight: "800",
      style: "normal",
    },
  ],
});

export const metadata: Metadata = {
  title: {
    default: "الإرشاد — الأرشيف الأدبي والفكري",
    template: "%s | الإرشاد",
  },
  description:
    "منصة الإرشاد الرقمية: أرشيف معرفي وأدبي وفكري يوثق وينشر المقالات والبحوث والدراسات والشعر والمؤلفات.",
  openGraph: {
    siteName: "الإرشاد",
    title: "الإرشاد — الأرشيف الأدبي والفكري",
    description:
      "أرشيف رقمي للمعرفة والأدب والبحوث والإسهامات الفكرية باللغة العربية.",
    locale: "ar_AR",
    type: "website",
  },
  other: {
    "content-language": "ar",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${notoNaskhArabic.variable} ${notoSansArabic.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF6EF] text-[#282421] antialiased selection:bg-[#76232C]/15 selection:text-[#76232C]">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
