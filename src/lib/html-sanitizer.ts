import { FilterXSS, escapeAttrValue } from "xss";

const EDITORIAL_IMAGE_DIMENSIONS: Record<string, { w: number; h: number; webp: boolean }> = {
  "archive-library": { w: 1200, h: 670, webp: true },
  "essay-qalam": { w: 1280, h: 720, webp: true },
  "research-manuscripts": { w: 1200, h: 675, webp: true },
  "cover-heritage": { w: 720, h: 960, webp: true },
  "cover-philosophy": { w: 720, h: 960, webp: true },
  "cover-poetry": { w: 720, h: 964, webp: true },
  "editorial/indian-madrasa-heritage": { w: 1280, h: 720, webp: true },
  "editorial/muhaddithat-manuscripts": { w: 1280, h: 720, webp: true },
  "editorial/hero-al-irshad-desk": { w: 1280, h: 720, webp: true },
  "editorial/about-sanctuary": { w: 1280, h: 720, webp: true },
  "editorial/banner-archive-shelves": { w: 1280, h: 720, webp: true },
  "editorial/banner-books-bindery": { w: 1280, h: 720, webp: true },
  "editorial/asala-muasara-dialogue": { w: 1280, h: 720, webp: true },
  "editorial/fajr-arches-poetry": { w: 1280, h: 720, webp: true },
  "editorial/slow-reading-desk": { w: 1280, h: 720, webp: true },
  "editorial/ethical-reason-scales": { w: 1280, h: 720, webp: true },
  "editorial/archival-editorial-dossier": { w: 1280, h: 720, webp: true },
};

function isSafeEditorialUrl(rawUrl: string, allowFragment: boolean): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (allowFragment && trimmed.startsWith("#")) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    return (
      protocol === "https:" ||
      protocol === "http:" ||
      (allowFragment && protocol === "mailto:")
    );
  } catch {
    return false;
  }
}

function sanitizeClassValue(raw: string): string {
  return raw
    .split(/\s+/)
    .map((c) => c.trim())
    .filter((c) => /^[a-zA-Z0-9_-]{1,48}$/.test(c))
    .join(" ");
}

function normalizeSanitizedImages(html: string): string {
  return html.replace(/<img\b([^>]*)>/gi, (fullTag, rawAttrs: string) => {
    const srcMatch = /\bsrc\s*=\s*(["'])([^"']*)\1/i.exec(rawAttrs);
    const srcVal = srcMatch?.[2]?.trim() || "";
    if (!srcVal || !isSafeEditorialUrl(srcVal, false)) {
      return "";
    }

    return fullTag.replace(
      /^<img\b([^>]*?)\bsrc\s*=\s*(["'])\/images\/([a-z0-9_/-]+)\.jpg\2([^>]*?)(\s*\/?)>$/i,
      (
        _match,
        before: string,
        quote: string,
        relName: string,
        after: string,
        selfClose: string
      ) => {
        const dims = EDITORIAL_IMAGE_DIMENSIONS[relName];
        const nextSrc = dims?.webp ? `/images/${relName}.webp` : `/images/${relName}.jpg`;
        const attrs = `${before}${after}`;
        const dimAttrs =
          dims && !/\bwidth\s*=/i.test(attrs) && !/\bheight\s*=/i.test(attrs)
            ? ` width="${dims.w}" height="${dims.h}"`
            : "";
        const perfAttrs =
          `${/\bloading\s*=/i.test(attrs) ? "" : ' loading="lazy"'}` +
          `${/\bdecoding\s*=/i.test(attrs) ? "" : ' decoding="async"'}`;
        return `<img${before}src=${quote}${nextSrc}${quote}${dimAttrs}${perfAttrs}${after}${selfClose}>`;
      }
    );
  });
}

const editorialXssFilter = new FilterXSS({
  allowList: {
    h1: ["id", "class", "dir"],
    h2: ["id", "class", "dir"],
    h3: ["id", "class", "dir"],
    h4: ["id", "class", "dir"],
    h5: ["id", "class", "dir"],
    h6: ["id", "class", "dir"],
    p: ["id", "class", "dir"],
    br: [],
    hr: ["class"],
    blockquote: ["id", "class", "dir"],
    pre: ["class"],
    code: ["class"],
    ul: ["id", "class", "dir"],
    ol: ["id", "class", "dir", "start"],
    li: ["id", "class", "dir"],
    strong: ["class"],
    b: ["class"],
    em: ["class"],
    i: ["class"],
    u: ["class"],
    s: ["class"],
    sub: ["id", "class"],
    sup: ["id", "class"],
    span: ["id", "class", "dir"],
    div: ["id", "class", "dir"],
    a: ["href", "name", "id", "target", "rel", "class"],
    img: ["src", "alt", "width", "height", "loading", "decoding", "class"],
    table: ["class"],
    thead: [],
    tbody: [],
    tr: [],
    th: ["colspan", "rowspan"],
    td: ["colspan", "rowspan"],
  },
  stripIgnoreTag: true,
  stripIgnoreTagBody: ["script", "style", "iframe", "object", "embed", "svg", "noscript"],
  css: false,
  safeAttrValue(tag, name, value) {
    const trimmed = String(value ?? "").trim();
    if (tag === "a" && name === "href") {
      return isSafeEditorialUrl(trimmed, true) ? escapeAttrValue(trimmed) : "#";
    }
    if (tag === "img" && name === "src") {
      return isSafeEditorialUrl(trimmed, false) ? escapeAttrValue(trimmed) : "";
    }
    if (name === "class") {
      const cleaned = sanitizeClassValue(trimmed);
      return cleaned ? escapeAttrValue(cleaned) : "";
    }
    if (name === "id" || name === "name") {
      return /^[a-zA-Z0-9_.:-]{1,64}$/.test(trimmed) ? escapeAttrValue(trimmed) : "";
    }
    if (name === "dir") {
      return trimmed === "rtl" || trimmed === "ltr" || trimmed === "auto" ? trimmed : "";
    }
    if (name === "target") {
      return trimmed === "_blank" ? "_blank" : "";
    }
    if (name === "rel") {
      return "noopener noreferrer";
    }
    return escapeAttrValue(trimmed);
  },
});

/**
 * Sanitizes rich editorial HTML using `xss` allowlists before persistence,
 * SSR rendering, Book Reader display, or PDF generation.
 */
export function sanitizeEditorialHtml(raw: string): string {
  if (!raw) return "";
  return normalizeSanitizedImages(editorialXssFilter.process(raw));
}
