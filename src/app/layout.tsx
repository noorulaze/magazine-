import type { Metadata } from "next";
import localFont from "next/font/local";
import { OFFICIAL_SITE_NAME, OFFICIAL_SITE_URL } from "@/lib/constants";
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

const DEFAULT_OG_IMAGE = "/images/editorial/hero-al-irshad-desk.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(OFFICIAL_SITE_URL),
  title: {
    default: `${OFFICIAL_SITE_NAME} — الأرشيف الأدبي والفكري`,
    template: `%s | ${OFFICIAL_SITE_NAME}`,
  },
  description:
    "مجلة مليبار الرقمية: أرشيف معرفي وأدبي وفكري يوثق وينشر المراجعات والمقالات والقصائد والقصص والآراء والمؤلفات.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    siteName: OFFICIAL_SITE_NAME,
    title: `${OFFICIAL_SITE_NAME} — الأرشيف الأدبي والفكري`,
    description:
      "أرشيف رقمي للمعرفة والأدب والبحوث والإسهامات الفكرية باللغة العربية.",
    url: OFFICIAL_SITE_URL,
    locale: "ar_AR",
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1280,
        height: 720,
        alt: `${OFFICIAL_SITE_NAME} — الأرشيف الأدبي والفكري`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${OFFICIAL_SITE_NAME} — الأرشيف الأدبي والفكري`,
    description:
      "أرشيف رقمي للمعرفة والأدب والبحوث والإسهامات الفكرية باللغة العربية.",
    images: [DEFAULT_OG_IMAGE],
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
      </body>
    </html>
  );
}
