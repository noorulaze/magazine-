import fs from "node:fs";
import path from "node:path";
import { getCategoryLabel } from "@/lib/constants";
import { formatArabicDate, toArabicDigits } from "@/lib/format";
import { escapeHtml, sanitizeEditorialHtml } from "@/lib/security";
import type { Publication } from "@/lib/types";

interface FontAsset {
  family: string;
  weight: string;
  dataUri: string;
}

const FONT_SPECS = [
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-arabic-400-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-latin-400-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-symbols-400-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-arabic-700-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "700",
  },
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-latin-700-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "700",
  },
  {
    pkg: "@fontsource/noto-naskh-arabic",
    file: "noto-naskh-arabic-symbols-700-normal.woff2",
    family: "Noto Naskh Arabic",
    weight: "700",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-arabic-400-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-latin-400-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-symbols-400-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "400",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-arabic-700-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "700",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-latin-700-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "700",
  },
  {
    pkg: "@fontsource/noto-sans-arabic",
    file: "noto-sans-arabic-arabic-800-normal.woff2",
    family: "Noto Sans Arabic",
    weight: "800",
  },
];

let cachedFontCss: string | null = null;
let cachedUiFontRule: string | null = null;

function getEmbeddedFontCss(): { fullCss: string; uiCss: string } {
  if (cachedFontCss !== null && cachedUiFontRule !== null) {
    return { fullCss: cachedFontCss, uiCss: cachedUiFontRule };
  }

  const rules: string[] = [];
  const uiRules: string[] = [];

  for (const spec of FONT_SPECS) {
    const absPath = path.join(
      process.cwd(),
      "node_modules",
      spec.pkg,
      "files",
      spec.file
    );
    if (!fs.existsSync(absPath)) continue;
    const b64 = fs.readFileSync(absPath).toString("base64");
    const dataUri = `data:font/woff2;base64,${b64}`;
    const asset: FontAsset = {
      family: spec.family,
      weight: spec.weight,
      dataUri,
    };
    const rule = `@font-face {
      font-family: '${asset.family}';
      font-style: normal;
      font-weight: ${asset.weight};
      font-display: block;
      src: url('${asset.dataUri}') format('woff2');
    }`;
    rules.push(rule);
    if (spec.family === "Noto Sans Arabic" && spec.weight === "400") {
      uiRules.push(rule);
    }
  }

  cachedFontCss = rules.join("\n");
  cachedUiFontRule = uiRules.join("\n");
  return { fullCss: cachedFontCss, uiCss: cachedUiFontRule };
}

function inlineLocalImages(html: string): string {
  const publicRoot = path.resolve(process.cwd(), "public");
  return html.replace(
    /<img\b([^>]*?)\bsrc\s*=\s*(["'])(\/images\/[^"']+)\2([^>]*?)>/gi,
    (match, before: string, quote: string, relUrl: string, after: string) => {
      const candidate = path.resolve(publicRoot, relUrl.replace(/^\/+/, ""));
      if (!candidate.startsWith(publicRoot + path.sep) || !fs.existsSync(candidate)) {
        return match;
      }
      const ext = path.extname(candidate).toLowerCase();
      const mime =
        ext === ".webp"
          ? "image/webp"
          : ext === ".png"
            ? "image/png"
            : ext === ".gif"
              ? "image/gif"
              : "image/jpeg";
      const b64 = fs.readFileSync(candidate).toString("base64");
      return `<img${before}src=${quote}data:${mime};base64,${b64}${quote}${after}>`;
    }
  );
}

export function buildPublicationPdfDocument(article: Publication): {
  html: string;
  headerTemplate: string;
  footerTemplate: string;
} {
  const { fullCss, uiCss } = getEmbeddedFontCss();
  const safeContentHtml = inlineLocalImages(
    sanitizeEditorialHtml(article.contentHtml)
  );
  const categoryLabel = escapeHtml(getCategoryLabel(article.category));
  const safeTitle = escapeHtml(article.title);
  const safeAuthor = article.authorName?.trim()
    ? escapeHtml(article.authorName.trim())
    : "";
  const formattedDate = article.publishedAt?.trim()
    ? escapeHtml(formatArabicDate(article.publishedAt.trim()))
    : "";
  const readingLabel = escapeHtml(
    `${toArabicDigits(article.readingMinutes)} دقائق للقراءة`
  );
  const safeExcerpt = article.excerpt?.trim()
    ? escapeHtml(article.excerpt.trim())
    : "";

  const metaParts: string[] = [];
  if (safeAuthor) {
    metaParts.push(`<span class="meta-item"><strong>الكاتب:</strong> ${safeAuthor}</span>`);
  }
  if (formattedDate) {
    metaParts.push(`<span class="meta-item"><strong>النشر:</strong> ${formattedDate}</span>`);
  }
  metaParts.push(`<span class="meta-item">${readingLabel}</span>`);

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle} | الإرشاد</title>
  <style>
    ${fullCss}

    @page {
      size: A4 portrait;
      margin: 21mm 17mm 22mm 17mm;
      background: #FAF6EF;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #FAF6EF;
      color: #282421;
      direction: rtl;
      unicode-bidi: isolate;
      font-family: 'Noto Naskh Arabic', serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    .masthead {
      border-bottom: 2px solid #B89554;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }

    .masthead-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .brand-mark {
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 10.5pt;
      font-weight: 800;
      color: #76232C;
      letter-spacing: 0;
    }

    .brand-sub {
      color: #77716A;
      font-weight: 400;
      margin-right: 6px;
    }

    .category-badge {
      display: inline-block;
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 9pt;
      font-weight: 700;
      color: #FAF6EF;
      background: #76232C;
      padding: 3px 12px;
      border-radius: 999px;
    }

    h1.doc-title {
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 20pt;
      font-weight: 700;
      line-height: 1.45;
      color: #76232C;
      margin: 0 0 10px 0;
      break-after: avoid-page;
      page-break-after: avoid;
    }

    .doc-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 9.5pt;
      color: #5E5750;
      margin-bottom: 12px;
    }

    .doc-meta strong {
      color: #244C3B;
      font-weight: 700;
    }

    .doc-excerpt {
      margin: 0;
      padding: 10px 14px 10px 10px;
      border-right: 3px solid #B89554;
      background: #EFE2D1;
      border-radius: 4px;
      font-size: 11.5pt;
      line-height: 1.85;
      color: #282421;
      break-inside: avoid;
    }

    .article-body {
      font-family: 'Noto Naskh Arabic', serif;
      font-size: 12.2pt;
      line-height: 2.02;
      color: #282421;
      text-align: right;
    }

    .article-body p {
      margin: 0 0 1.05em 0;
      orphans: 3;
      widows: 3;
    }

    .article-body h2 {
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 14.5pt;
      font-weight: 700;
      color: #76232C;
      line-height: 1.45;
      margin: 1.6em 0 0.55em 0;
      break-after: avoid-page;
      page-break-after: avoid;
    }

    .article-body h3 {
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 12.5pt;
      font-weight: 700;
      color: #244C3B;
      line-height: 1.5;
      margin: 1.3em 0 0.45em 0;
      break-after: avoid-page;
      page-break-after: avoid;
    }

    .article-body blockquote {
      background: #EFE2D1;
      border-right: 3px solid #76232C;
      border-radius: 4px;
      padding: 10px 14px;
      margin: 1.2em 0;
      font-size: 11.5pt;
      line-height: 1.9;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .article-body ul,
    .article-body ol {
      margin: 0.7em 0 1.1em 0;
      padding-right: 1.5em;
      padding-left: 0;
    }

    .article-body ul {
      list-style-type: disc;
    }

    .article-body ol {
      list-style-type: decimal;
    }

    .article-body li {
      margin-bottom: 0.45em;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .article-body img {
      display: block;
      max-width: 100%;
      max-height: 150mm;
      width: auto;
      height: auto;
      margin: 1.2em auto;
      border-radius: 6px;
      border: 1px solid #D5BE94;
      break-inside: avoid;
    }

    .article-body a {
      color: #76232C;
      text-decoration: none;
    }

    .article-body sup {
      font-size: 0.72em;
      color: #76232C;
      font-weight: 700;
    }

    .article-body hr {
      border: none;
      border-top: 1px solid #D5BE94;
      margin: 1.6em 0;
    }

    .article-body .poetry-block {
      background: #EFE2D1;
      border-top: 2px solid #B89554;
      border-bottom: 2px solid #B89554;
      padding: 14px 12px;
      margin: 1.3em 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
      break-inside: avoid-page;
      page-break-inside: avoid;
    }

    .article-body .poetry-line {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 18px;
      margin: 0 !important;
      text-align: center;
      font-size: 11.8pt;
      line-height: 1.85;
      break-inside: avoid;
    }

    .doc-colophon {
      margin-top: 24px;
      padding-top: 10px;
      border-top: 1px solid #D5BE94;
      font-family: 'Noto Sans Arabic', sans-serif;
      font-size: 8.5pt;
      color: #77716A;
      display: flex;
      justify-content: space-between;
      break-inside: avoid;
    }
  </style>
</head>
<body>
  <header class="masthead">
    <div class="masthead-top">
      <div class="brand-mark">
        الإرشاد <span class="brand-sub">| الأرشيف الأدبي والفكري</span>
      </div>
      <span class="category-badge">${categoryLabel}</span>
    </div>
    <h1 class="doc-title">${safeTitle}</h1>
    <div class="doc-meta">${metaParts.join("")}</div>
    ${safeExcerpt ? `<p class="doc-excerpt">${safeExcerpt}</p>` : ""}
  </header>

  <main class="article-body">
    ${safeContentHtml}
  </main>

  <footer class="doc-colophon">
    <span>الأرشيف الرقمي لمجلة الإرشاد</span>
    <span>نسخة مقروءة محفوظة بصيغة PDF</span>
  </footer>
</body>
</html>`;

  const headerTitle =
    article.title.length > 72 ? `${article.title.slice(0, 72)}...` : article.title;

  const headerTemplate = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<style>
  ${uiCss}
  .h {
    width: 100%;
    padding: 0 17mm;
    font-family: 'Noto Sans Arabic', sans-serif;
    font-size: 8pt;
    color: #77716A;
    direction: rtl;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 0.5pt solid #E3D8C9;
    padding-bottom: 4px;
    -webkit-print-color-adjust: exact;
  }
  .b { color: #76232C; font-weight: 700; }
</style>
</head>
<body>
  <div class="h">
    <span class="b">الإرشاد</span>
    <span>${escapeHtml(headerTitle)}</span>
  </div>
</body>
</html>`;

  const footerTemplate = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<style>
  ${uiCss}
  .f {
    width: 100%;
    padding: 0 17mm;
    font-family: 'Noto Sans Arabic', sans-serif;
    font-size: 8pt;
    color: #77716A;
    direction: rtl;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 0.5pt solid #E3D8C9;
    padding-top: 4px;
    -webkit-print-color-adjust: exact;
  }
</style>
</head>
<body>
  <div class="f">
    <span>صفحة <span class="pageNumber"></span> من <span class="totalPages"></span></span>
    <span>أرشيف الإرشاد للأدب والفكر</span>
  </div>
</body>
</html>`;

  return { html, headerTemplate, footerTemplate };
}
