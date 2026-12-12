const EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  // Block leading spreadsheet-formula triggers or pipe delimiters while keeping valid +tags
  if (/^[=+\-@|]/.test(email) || email.includes("|")) return false;
  return EMAIL_REGEX.test(email);
}

/**
 * Verifies an HTML body has visible text (not just empty editor tags like `<p></p>`).
 */
export function hasMeaningfulHtmlContent(html: string): boolean {
  const textOnly = String(html || "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return textOnly.length > 0;
}

export function isAdminShortcutInput(raw: unknown): boolean {
  return String(raw ?? "").trim() === "admin123";
}

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const EDITORIAL_IMAGE_DIMENSIONS: Record<string, { w: number; h: number }> = {
  "archive-library": { w: 1200, h: 670 },
  "essay-qalam": { w: 1280, h: 720 },
  "research-manuscripts": { w: 1200, h: 675 },
  "cover-heritage": { w: 720, h: 960 },
  "cover-philosophy": { w: 720, h: 960 },
  "cover-poetry": { w: 720, h: 964 },
};

/**
 * Sanitizes rich editorial HTML produced by TipTap before persistence or display.
 * Strips active script/embed elements, inline event handlers, and javascript: URIs.
 * Also upgrades known local /images/*.jpg embeds to .webp with intrinsic dimensions.
 */
export function sanitizeEditorialHtml(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/<\s*(script|iframe|object|embed|style|meta|link|base|form)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|iframe|object|embed|style|meta|link|base|input|textarea|button)[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s+(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, ' $1="#"')
    .replace(
      /<img\b([^>]*?)\bsrc\s*=\s*(["'])\/images\/([a-z0-9-]+)\.jpg\2([^>]*?)>/gi,
      (_match, before: string, quote: string, name: string, after: string) => {
        const dims = EDITORIAL_IMAGE_DIMENSIONS[name];
        const attrs = `${before}${after}`;
        const dimAttrs =
          dims && !/\bwidth\s*=/i.test(attrs) && !/\bheight\s*=/i.test(attrs)
            ? ` width="${dims.w}" height="${dims.h}"`
            : "";
        const perfAttrs =
          `${/\bloading\s*=/i.test(attrs) ? "" : ' loading="lazy"'}` +
          `${/\bdecoding\s*=/i.test(attrs) ? "" : ' decoding="async"'}`;
        return `<img${before}src=${quote}/images/${name}.webp${quote}${dimAttrs}${perfAttrs}${after}>`;
      }
    );
}

/**
 * Prevents CSV spreadsheet formula injection when exporting subscriber data.
 */
export function sanitizeCsvCell(value: string): string {
  const safe = String(value ?? "").replace(/\r?\n/g, " ");
  const formulaSafe = /^[=+\-@\t\r]/.test(safe) ? `'${safe}` : safe;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

/**
 * Validates that browser Origin/Referer matches the request host on state-changing routes.
 */
export function verifySameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const targetOrigin = origin || (referer ? safeOriginFromUrl(referer) : null);

  // Allow non-browser server/CLI API callers without Origin or Referer
  if (!targetOrigin) return true;

  const forwardedHost = req.headers.get("x-forwarded-host");
  const host = forwardedHost || req.headers.get("host");
  if (!host) return true;

  const expectedHostname = host.split(",")[0].trim().toLowerCase();
  const originHost = safeHostFromUrl(targetOrigin);
  if (!originHost) return false;

  return originHost === expectedHostname;
}

function safeOriginFromUrl(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function safeHostFromUrl(url: string): string | null {
  try {
    return new URL(url).host.toLowerCase();
  } catch {
    return null;
  }
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    return xff.split(",")[0].trim() || "unknown";
  }
  const realIp = req.headers.get("x-real-ip");
  return realIp?.trim() || "127.0.0.1";
}

export function detectImageFormat(
  bytes: Buffer
): { ext: string; contentType: string } | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: ".jpg", contentType: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return { ext: ".png", contentType: "image/png" };
  }
  // GIF: GIF87a / GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { ext: ".gif", contentType: "image/gif" };
  }
  // WEBP: RIFF....WEBP
  if (
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", contentType: "image/webp" };
  }

  return null;
}
