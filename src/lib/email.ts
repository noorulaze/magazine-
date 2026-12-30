import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import {
  CATEGORIES,
  getCategoryLabel,
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_SITE_NAME,
} from "./constants";
import { dbAll, dbInsert, dbRun, isVercelWithoutPersistentDb } from "./db";
import { getActiveSubscribersForNotification } from "./queries";
import { escapeHtml, isValidEmail, normalizeEmail } from "./security";

export type EmailTransportConfig =
  | {
      enabled: false;
      mode: "disabled";
      reason: string;
      replyTo: string;
    }
  | {
      enabled: true;
      mode: "gmail_smtp";
      user: string;
      appPassword: string;
      replyTo: string;
    }
  | {
      enabled: true;
      mode: "resend";
      apiKey: string;
      from: string;
      fromEmail: string;
      replyTo: string;
    };

export interface EmailConfigDiagnostics {
  enabled: boolean;
  emailEnabledFlag: boolean;
  configuredProvider: string;
  activeMode: "disabled" | "gmail_smtp" | "resend";
  hasResendApiKey: boolean;
  hasEmailFrom: boolean;
  emailFromValid: boolean;
  emailFromIsCustomDomain: boolean;
  sandboxSenderAllowed: boolean;
  hasReplyTo: boolean;
  reason?: string;
}

export interface TransactionalEmailRequest {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  tags?: Array<{ name: string; value: string }>;
}

export interface TransactionalEmailResult {
  status: "sent" | "skipped" | "failed";
  provider: "resend" | "gmail_smtp" | "disabled";
  messageId: string | null;
  attempts: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface ResendLikeClient {
  emails: {
    send: (
      payload: {
        from: string;
        to: string[];
        subject: string;
        html: string;
        text: string;
        replyTo?: string;
        headers?: Record<string, string>;
        tags?: Array<{ name: string; value: string }>;
      },
      options?: { idempotencyKey?: string }
    ) => Promise<{
      data?: { id?: string } | null;
      error?: { message?: string; name?: string; statusCode?: number | null } | null;
    }>;
  };
}

export interface EmailSendDeps {
  transport?: EmailTransportConfig;
  resendClientFactory?: (apiKey: string) => ResendLikeClient;
  sleep?: (ms: number) => Promise<void>;
  maxRetries?: number;
}

const DEFAULT_RETRY_DELAYS_MS = [250, 600];

export function stripHeaderNewlines(value: string): string {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

export function maskEmailForLog(email: string): string {
  const cleaned = normalizeEmail(email);
  const [local, domain] = cleaned.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export function sanitizeEmailLogMessage(raw: unknown): string {
  const text = raw instanceof Error ? raw.message : String(raw ?? "Unknown email error");
  return text
    .replace(/re_[A-Za-z0-9_-]{8,}/g, "[REDACTED_KEY]")
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, "Bearer [REDACTED]")
    .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, (m) => maskEmailForLog(m))
    .replace(/token=[A-Za-z0-9%._-]+/gi, "token=[REDACTED]")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, 240);
}

/**
 * Extracts the bare email address from either `news@domain.com` or
 * `"Display Name" <news@domain.com>` and validates it safely.
 */
export function parseSenderAddress(rawFrom: string): {
  raw: string;
  email: string;
  valid: boolean;
  domain: string;
  isCustomVerifiedCandidate: boolean;
} {
  const cleaned = stripHeaderNewlines(rawFrom);
  if (!cleaned) {
    return { raw: "", email: "", valid: false, domain: "", isCustomVerifiedCandidate: false };
  }
  const angleMatch = /<([^<>]+)>\s*$/.exec(cleaned);
  const extracted = normalizeEmail(angleMatch ? angleMatch[1] : cleaned);
  const valid = isValidEmail(extracted);
  const domain = valid ? extracted.split("@")[1] || "" : "";
  const blockedPublicOrSandbox =
    domain === "gmail.com" ||
    domain === "googlemail.com" ||
    domain === "yahoo.com" ||
    domain === "outlook.com" ||
    domain === "hotmail.com" ||
    domain === "resend.dev" ||
    domain.endsWith(".resend.dev");
  return {
    raw: cleaned,
    email: extracted,
    valid,
    domain,
    isCustomVerifiedCandidate: valid && !blockedPublicOrSandbox,
  };
}

function isSandboxSenderAllowed(): boolean {
  return (
    process.env.VERCEL_ENV !== "production" &&
    process.env.RESEND_ALLOW_SANDBOX_SENDER?.trim().toLowerCase() === "true"
  );
}

function isValidApiKeyFormat(apiKey: string): boolean {
  return apiKey.length >= 8 && !/\s/.test(apiKey);
}

function buildSafeIdempotencyKey(rawKey: string | undefined): string | undefined {
  if (!rawKey) return undefined;
  const cleaned = rawKey.trim();
  if (!cleaned) return undefined;
  if (cleaned.length <= 240 && /^[A-Za-z0-9:_./-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `idemp:${crypto.createHash("sha256").update(cleaned).digest("hex")}`;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientResendFailure(statusCode: number | null | undefined, message: string): boolean {
  if (typeof statusCode === "number") {
    if (statusCode === 429 || statusCode === 408 || statusCode === 409) return true;
    if (statusCode >= 500 && statusCode <= 599) return true;
    if (statusCode >= 400 && statusCode < 500) return false;
  }
  return /timeout|econnreset|etimedout|enotfound|fetch failed|rate limit|temporar/i.test(
    message
  );
}

export function resolveEmailTransportConfig(): EmailTransportConfig {
  const rawReplyTo = normalizeEmail(process.env.EMAIL_REPLY_TO);
  const replyTo = isValidEmail(rawReplyTo) ? rawReplyTo : OFFICIAL_CONTACT_EMAIL;
  const explicitlyEnabled =
    process.env.EMAIL_ENABLED?.trim().toLowerCase() === "true";

  if (!explicitlyEnabled) {
    return {
      enabled: false,
      mode: "disabled",
      reason:
        "تم إبقاء إرسال البريد الإلكتروني معطّلاً بأمان (EMAIL_ENABLED غير مفعّل).",
      replyTo,
    };
  }

  const provider = (process.env.EMAIL_PROVIDER || "disabled")
    .trim()
    .toLowerCase();

  if (provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY?.trim() || "";
    const parsedFrom = parseSenderAddress(process.env.EMAIL_FROM || "");
    const allowSandbox =
      isSandboxSenderAllowed() &&
      parsedFrom.valid &&
      parsedFrom.email === "onboarding@resend.dev";

    if (!isValidApiKeyFormat(apiKey)) {
      return {
        enabled: false,
        mode: "disabled",
        reason: "مفتاح RESEND_API_KEY مفقود أو غير صالح على الخادم.",
        replyTo,
      };
    }

    if (!parsedFrom.valid || (!parsedFrom.isCustomVerifiedCandidate && !allowSandbox)) {
      return {
        enabled: false,
        mode: "disabled",
        reason:
          "إعداد Resend يتطلب عنوان EMAIL_FROM صالحاً على نطاق مخصّص موثّق (لا يُسمح بـ @gmail.com أو @resend.dev في الإنتاج).",
        replyTo,
      };
    }

    return {
      enabled: true,
      mode: "resend",
      apiKey,
      from: parsedFrom.raw,
      fromEmail: parsedFrom.email,
      replyTo,
    };
  }

  if (provider === "gmail_smtp") {
    const user = process.env.GMAIL_SMTP_USER?.trim() || "";
    const appPassword = process.env.GMAIL_APP_PASSWORD?.trim() || "";
    if (!user || !appPassword || !isValidEmail(normalizeEmail(user))) {
      return {
        enabled: false,
        mode: "disabled",
        reason:
          "إعدادات Gmail SMTP غير مكتملة على الخادم (GMAIL_SMTP_USER / GMAIL_APP_PASSWORD).",
        replyTo,
      };
    }
    return {
      enabled: true,
      mode: "gmail_smtp",
      user,
      appPassword,
      replyTo,
    };
  }

  return {
    enabled: false,
    mode: "disabled",
    reason: "مزود الإرسال البريدي (EMAIL_PROVIDER) غير مهيأ بعد على الخادم.",
    replyTo,
  };
}

/**
 * Safe boolean-only diagnostics (never exposes API keys, passwords, or raw secrets).
 */
export function getEmailConfigDiagnostics(): EmailConfigDiagnostics {
  const emailEnabledFlag =
    process.env.EMAIL_ENABLED?.trim().toLowerCase() === "true";
  const configuredProvider = (process.env.EMAIL_PROVIDER || "disabled")
    .trim()
    .toLowerCase();
  const apiKey = process.env.RESEND_API_KEY?.trim() || "";
  const parsedFrom = parseSenderAddress(process.env.EMAIL_FROM || "");
  const rawReplyTo = normalizeEmail(process.env.EMAIL_REPLY_TO);
  const resolved = resolveEmailTransportConfig();

  return {
    enabled: resolved.enabled,
    emailEnabledFlag,
    configuredProvider,
    activeMode: resolved.mode,
    hasResendApiKey: isValidApiKeyFormat(apiKey),
    hasEmailFrom: Boolean(parsedFrom.raw),
    emailFromValid: parsedFrom.valid,
    emailFromIsCustomDomain: parsedFrom.isCustomVerifiedCandidate,
    sandboxSenderAllowed: isSandboxSenderAllowed(),
    hasReplyTo: isValidEmail(rawReplyTo),
    reason: resolved.enabled ? undefined : resolved.reason,
  };
}

export function resolveAdminNotificationRecipient(): string {
  const candidates = [
    process.env.EMAIL_ADMIN_TO,
    process.env.ADMIN_EMAIL,
    OFFICIAL_CONTACT_EMAIL,
  ];
  for (const c of candidates) {
    const normalized = normalizeEmail(c);
    if (isValidEmail(normalized)) return normalized;
  }
  return OFFICIAL_CONTACT_EMAIL;
}

export function getPublicSiteUrl(requestOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  if (requestOrigin && /^https?:\/\//i.test(requestOrigin)) {
    return requestOrigin.replace(/\/$/, "");
  }
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodHost) return `https://${prodHost.replace(/^https?:\/\//, "")}`;
  const vercelHost = process.env.VERCEL_URL?.trim();
  if (vercelHost) return `https://${vercelHost.replace(/^https?:\/\//, "")}`;
  return "http://localhost:3000";
}

/**
 * Sends a single transactional email via the active provider (Resend preferred)
 * with recipient validation, header-newline stripping, bounded retry for transient
 * errors, idempotency keys, and secret-free logging.
 */
export async function sendTransactionalEmail(
  input: TransactionalEmailRequest,
  deps: EmailSendDeps = {}
): Promise<TransactionalEmailResult> {
  const recipient = normalizeEmail(input.to);
  if (!isValidEmail(recipient)) {
    return {
      status: "failed",
      provider: "disabled",
      messageId: null,
      attempts: 0,
      errorCode: "INVALID_RECIPIENT",
      errorMessage: "عنوان البريد الإلكتروني للمستلم غير صالح.",
    };
  }

  const transport = deps.transport ?? resolveEmailTransportConfig();
  if (!transport.enabled) {
    return {
      status: "skipped",
      provider: "disabled",
      messageId: null,
      attempts: 0,
      errorCode: "EMAIL_DISABLED",
      errorMessage: transport.reason,
    };
  }

  const subject = stripHeaderNewlines(input.subject);
  if (!subject) {
    return {
      status: "failed",
      provider: transport.mode,
      messageId: null,
      attempts: 0,
      errorCode: "EMPTY_SUBJECT",
      errorMessage: "عنوان الرسالة فارغ.",
    };
  }

  const candidateReplyTo = normalizeEmail(input.replyTo);
  const replyTo = isValidEmail(candidateReplyTo)
    ? candidateReplyTo
    : transport.replyTo;
  const idempotencyKey = buildSafeIdempotencyKey(input.idempotencyKey);
  const maxRetries = Math.max(0, Math.min(3, deps.maxRetries ?? DEFAULT_RETRY_DELAYS_MS.length));
  const sleep = deps.sleep ?? defaultSleep;

  if (transport.mode === "resend") {
    const client: ResendLikeClient = deps.resendClientFactory
      ? deps.resendClientFactory(transport.apiKey)
      : (new Resend(transport.apiKey) as unknown as ResendLikeClient);

    let lastCode = "PROVIDER_ERROR";
    let lastMsg = "فشل الاتصال بمزود Resend.";

    for (let attempt = 1; attempt <= maxRetries + 1; attempt += 1) {
      try {
        const res = await client.emails.send(
          {
            from: transport.from,
            to: [recipient],
            subject,
            html: input.html,
            text: input.text,
            replyTo,
            headers: input.headers,
            tags: input.tags,
          },
          idempotencyKey ? { idempotencyKey } : undefined
        );

        if (!res?.error && res?.data?.id) {
          return {
            status: "sent",
            provider: "resend",
            messageId: res.data.id,
            attempts: attempt,
          };
        }

        if (!res?.error && !res?.data?.id) {
          return {
            status: "sent",
            provider: "resend",
            messageId: null,
            attempts: attempt,
          };
        }

        const statusCode = res.error?.statusCode ?? null;
        lastCode = statusCode ? `HTTP_${statusCode}` : res.error?.name || "RESEND_ERROR";
        lastMsg = sanitizeEmailLogMessage(res.error?.message || "خطأ من مزود Resend");

        const shouldRetry =
          attempt <= maxRetries && isTransientResendFailure(statusCode, lastMsg);
        if (!shouldRetry) {
          console.error(
            `[EMAIL] provider=resend status=failed to=${maskEmailForLog(recipient)} code=${lastCode} attempt=${attempt} err="${lastMsg}"`
          );
          return {
            status: "failed",
            provider: "resend",
            messageId: null,
            attempts: attempt,
            errorCode: lastCode,
            errorMessage: lastMsg,
          };
        }

        await sleep(DEFAULT_RETRY_DELAYS_MS[Math.min(attempt - 1, DEFAULT_RETRY_DELAYS_MS.length - 1)]);
      } catch (err) {
        lastCode = "NETWORK_ERROR";
        lastMsg = sanitizeEmailLogMessage(err);
        const shouldRetry =
          attempt <= maxRetries && isTransientResendFailure(null, lastMsg);
        if (!shouldRetry) {
          console.error(
            `[EMAIL] provider=resend status=failed to=${maskEmailForLog(recipient)} code=${lastCode} attempt=${attempt} err="${lastMsg}"`
          );
          return {
            status: "failed",
            provider: "resend",
            messageId: null,
            attempts: attempt,
            errorCode: lastCode,
            errorMessage: lastMsg,
          };
        }
        await sleep(DEFAULT_RETRY_DELAYS_MS[Math.min(attempt - 1, DEFAULT_RETRY_DELAYS_MS.length - 1)]);
      }
    }

    return {
      status: "failed",
      provider: "resend",
      messageId: null,
      attempts: maxRetries + 1,
      errorCode: lastCode,
      errorMessage: lastMsg,
    };
  }

  // Fallback legacy transport: Gmail SMTP (only when EMAIL_PROVIDER=gmail_smtp)
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: transport.user,
        pass: transport.appPassword,
      },
    });
    const info = await transporter.sendMail({
      from: `"${OFFICIAL_SITE_NAME}" <${transport.user}>`,
      to: recipient,
      replyTo,
      subject,
      html: input.html,
      text: input.text,
      headers: input.headers,
    });
    return {
      status: "sent",
      provider: "gmail_smtp",
      messageId: info.messageId ?? null,
      attempts: 1,
    };
  } catch (err) {
    const safeMsg = sanitizeEmailLogMessage(err);
    console.error(
      `[EMAIL] provider=gmail_smtp status=failed to=${maskEmailForLog(recipient)} err="${safeMsg}"`
    );
    return {
      status: "failed",
      provider: "gmail_smtp",
      messageId: null,
      attempts: 1,
      errorCode: "SMTP_ERROR",
      errorMessage: safeMsg,
    };
  }
}

/* ============================================================
   ARABIC RTL RESPONSIVE EMAIL TEMPLATES
   ============================================================ */

function renderEditorialEmailLayout(params: {
  title: string;
  badgeText: string;
  bodyHtml: string;
  footerHtml: string;
}): string {
  const { title, badgeText, bodyHtml, footerHtml } = params;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — ${OFFICIAL_SITE_NAME}</title>
</head>
<body dir="rtl" style="margin:0;padding:0;background-color:#FAF6EF;color:#282421;font-family:'Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;text-align:right;">
  <table role="presentation" dir="rtl" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF6EF;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" dir="rtl" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFDF9;border:1px solid #D5BE94;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#76232C;padding:22px 26px;border-bottom:3px solid #B89554;text-align:right;">
              <div style="font-size:24px;font-weight:800;color:#FAF6EF;line-height:1.3;">${OFFICIAL_SITE_NAME}</div>
              <div style="font-size:12px;color:#EFE2D1;margin-top:4px;line-height:1.5;">أرشيف رقمي للمعرفة والأدب والبحوث والإسهامات الفكرية</div>
            </td>
          </tr>
          <tr>
            <td style="padding:26px;text-align:right;">
              <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#244C3B;color:#FAF6EF;font-size:12px;font-weight:700;margin-bottom:14px;">
                ${escapeHtml(badgeText)}
              </div>
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#EFE2D1;padding:18px 26px;border-top:1px solid #D5BE94;text-align:right;font-size:12px;line-height:1.8;color:#5E5750;">
              ${footerHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export interface NotificationTargetItem {
  itemType: "publication" | "book";
  itemId: number;
  title: string;
  slug: string;
  category: string;
  description: string;
  coverImage?: string;
  authorName?: string;
}

export interface NotificationOutcome {
  triggered: boolean;
  status: "sent" | "partial" | "failed" | "skipped";
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  message: string;
}

function buildPublicationEmailHtml(params: {
  item: NotificationTargetItem;
  itemUrl: string;
  unsubscribeUrl: string;
  categoryLabel: string;
}): string {
  const { item, itemUrl, unsubscribeUrl, categoryLabel } = params;
  const safeTitle = escapeHtml(item.title);
  const safeDesc = escapeHtml(item.description);
  const safeAuthor = escapeHtml(item.authorName || OFFICIAL_SITE_NAME);
  const actionLabel =
    item.itemType === "book" ? "استعرض الكتاب في المكتبة" : "اقرأ المادة كاملة";

  return renderEditorialEmailLayout({
    title: item.title,
    badgeText: `إصدار جديد • ${categoryLabel}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.5;color:#76232C;font-weight:800;">
        ${safeTitle}
      </h1>
      <p style="margin:0 0 14px 0;font-size:13px;color:#77716A;">
        بقلم: ${safeAuthor}
      </p>
      <p style="margin:0 0 22px 0;font-size:15px;line-height:1.9;color:#282421;">
        ${safeDesc}
      </p>
      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:999px;background-color:#76232C;">
            <a href="${escapeHtml(itemUrl)}" style="display:inline-block;padding:12px 24px;color:#FAF6EF;font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;">
              ${actionLabel} ←
            </a>
          </td>
        </tr>
      </table>`,
    footerHtml: `
      <div>تصلكم هذه الرسالة لاشتراككم في النشرة البريدية لموقع <strong>${OFFICIAL_SITE_NAME}</strong>.</div>
      <div style="margin-top:6px;">
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#76232C;font-weight:700;text-decoration:underline;">
          إلغاء الاشتراك من النشرة البريدية
        </a>
      </div>`,
  });
}

function buildPublicationEmailText(params: {
  item: NotificationTargetItem;
  itemUrl: string;
  unsubscribeUrl: string;
  categoryLabel: string;
}): string {
  const { item, itemUrl, unsubscribeUrl, categoryLabel } = params;
  return [
    `${OFFICIAL_SITE_NAME} — إصدار جديد (${categoryLabel})`,
    "",
    item.title,
    `بقلم: ${item.authorName || OFFICIAL_SITE_NAME}`,
    "",
    item.description,
    "",
    `للقراءة والمطالعة: ${itemUrl}`,
    "",
    "---",
    `لإلغاء الاشتراك من النشرة البريدية: ${unsubscribeUrl}`,
  ].join("\n");
}

/* ============================================================
   HIGH-LEVEL WORKFLOWS
   ============================================================ */

export async function sendSubscriptionConfirmationEmail(
  params: {
    email: string;
    unsubscribeToken: string;
    requestOrigin?: string;
    isReactivation?: boolean;
  },
  deps: EmailSendDeps = {}
): Promise<TransactionalEmailResult> {
  const siteUrl = getPublicSiteUrl(params.requestOrigin);
  const archiveUrl = `${siteUrl}/archive`;
  const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(
    params.unsubscribeToken
  )}`;
  const sectionNames = CATEGORIES.map((c) => c.label).join("، ");
  const dateStamp = new Date().toISOString().slice(0, 10);
  const recipientDigest = crypto
    .createHash("sha256")
    .update(normalizeEmail(params.email))
    .digest("hex")
    .slice(0, 16);

  const heading = params.isReactivation
    ? "تمت إعادة تفعيل اشتراكك بنجاح"
    : "أهلاً بك في النشرة البريدية";
  const intro = params.isReactivation
    ? `تمت إعادة تفعيل اشتراكك في النشرة البريدية لمجلة <strong>${OFFICIAL_SITE_NAME}</strong>. ستصلك تحديثاتنا عند نشر إصدارات جديدة.`
    : `تم تسجيل بريدك الإلكتروني بنجاح في النشرة البريدية لمجلة <strong>${OFFICIAL_SITE_NAME}</strong>. ستصلك تحديثات مختارة عند نشر محتوى جديد دون رسائل غير ضرورية.`;

  const html = renderEditorialEmailLayout({
    title: heading,
    badgeText: params.isReactivation ? "إعادة تفعيل الاشتراك" : "تأكيد الاشتراك",
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.5;color:#76232C;font-weight:800;">
        ${escapeHtml(heading)}
      </h1>
      <p style="margin:0 0 16px 0;font-size:15px;line-height:1.9;color:#282421;">
        ${intro}
      </p>
      <p style="margin:0 0 22px 0;font-size:14px;line-height:1.85;color:#5E5750;background-color:#FAF6EF;border-right:3px solid #B89554;padding:12px 14px;border-radius:6px;">
        <strong>أقسام النشر:</strong> ${escapeHtml(sectionNames)}، إلى جانب المؤلفات الجديدة عند إضافتها إلى المكتبة.
      </p>
      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:999px;background-color:#76232C;">
            <a href="${escapeHtml(archiveUrl)}" style="display:inline-block;padding:12px 24px;color:#FAF6EF;font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;">
              تصفح الأرشيف ←
            </a>
          </td>
        </tr>
      </table>`,
    footerHtml: `
      <div>إن لم تقم بهذا الاشتراك بنفسك، يمكنك إلغاؤه مباشرة عبر الرابط أدناه:</div>
      <div style="margin-top:6px;">
        <a href="${escapeHtml(unsubscribeUrl)}" style="color:#76232C;font-weight:700;text-decoration:underline;">
          إلغاء الاشتراك من النشرة البريدية
        </a>
      </div>`,
  });

  const text = [
    `${OFFICIAL_SITE_NAME} — ${heading}`,
    "",
    params.isReactivation
      ? `تمت إعادة تفعيل اشتراكك في النشرة البريدية لمجلة ${OFFICIAL_SITE_NAME}.`
      : `تم تسجيل بريدك الإلكتروني بنجاح في النشرة البريدية لمجلة ${OFFICIAL_SITE_NAME}.`,
    `أقسام النشر: ${sectionNames}.`,
    "",
    `تصفح الأرشيف: ${archiveUrl}`,
    `إلغاء الاشتراك: ${unsubscribeUrl}`,
  ].join("\n");

  return sendTransactionalEmail(
    {
      to: params.email,
      subject: `${heading} — ${OFFICIAL_SITE_NAME}`,
      html,
      text,
      headers: {
        "List-Unsubscribe": `<${unsubscribeUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
      idempotencyKey: `sub-confirm:${params.isReactivation ? "react" : "new"}:${recipientDigest}:${dateStamp}`,
      tags: [{ name: "type", value: "subscription_confirmation" }],
    },
    deps
  );
}

export async function sendAdminContactNotificationEmail(
  params: {
    messageId: number;
    senderName: string;
    senderEmail: string;
    subject: string;
    message: string;
    requestOrigin?: string;
  },
  deps: EmailSendDeps = {}
): Promise<TransactionalEmailResult> {
  const adminRecipient = resolveAdminNotificationRecipient();
  const siteUrl = getPublicSiteUrl(params.requestOrigin);
  const adminUrl = `${siteUrl}/admin`;
  const safeName = escapeHtml(params.senderName);
  const safeEmail = escapeHtml(params.senderEmail);
  const safeSubject = escapeHtml(params.subject || "رسالة تواصل بدون عنوان");
  const safeMessageHtml = escapeHtml(params.message).replace(/\n/g, "<br />");

  const html = renderEditorialEmailLayout({
    title: "رسالة تواصل جديدة",
    badgeText: `تنبيه الإدارة • رسالة #${params.messageId}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.5;color:#76232C;font-weight:800;">
        رسالة تواصل جديدة في ${OFFICIAL_SITE_NAME}
      </h1>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px 0;background-color:#FAF6EF;border:1px solid #E3D8C9;border-radius:10px;padding:14px;">
        <tr>
          <td style="font-size:13px;line-height:1.9;color:#282421;">
            <div><strong>المرسل:</strong> ${safeName}</div>
            <div><strong>البريد الإلكتروني:</strong> <span dir="ltr">${safeEmail}</span></div>
            <div><strong>الموضوع:</strong> ${safeSubject}</div>
          </td>
        </tr>
      </table>
      <div style="margin:0 0 22px 0;font-size:14px;line-height:1.9;color:#282421;border-right:3px solid #244C3B;padding:10px 14px;background-color:#FFFDF9;">
        ${safeMessageHtml}
      </div>
      <table role="presentation" cellspacing="0" cellpadding="0">
        <tr>
          <td style="border-radius:999px;background-color:#244C3B;">
            <a href="${escapeHtml(adminUrl)}" style="display:inline-block;padding:11px 22px;color:#FAF6EF;font-size:13px;font-weight:700;text-decoration:none;border-radius:999px;">
              فتح لوحة الإدارة ←
            </a>
          </td>
        </tr>
      </table>`,
    footerHtml: `
      <div>تم حفظ هذه الرسالة في قاعدة البيانات. يمكنك الرد مباشرة عبر البريد للرد على المرسل.</div>`,
  });

  const text = [
    `تنبيه الإدارة — رسالة تواصل جديدة (#${params.messageId})`,
    `المرسل: ${params.senderName}`,
    `البريد: ${params.senderEmail}`,
    `الموضوع: ${params.subject || "رسالة تواصل بدون عنوان"}`,
    "",
    params.message,
    "",
    `لوحة الإدارة: ${adminUrl}`,
  ].join("\n");

  return sendTransactionalEmail(
    {
      to: adminRecipient,
      replyTo: params.senderEmail,
      subject: `رسالة تواصل جديدة: ${params.subject || params.senderName}`,
      html,
      text,
      idempotencyKey: `admin-contact:${params.messageId}`,
      tags: [{ name: "type", value: "admin_contact_alert" }],
    },
    deps
  );
}

export async function sendAdminTestEmail(
  params: {
    to: string;
    requestOrigin?: string;
  },
  deps: EmailSendDeps = {}
): Promise<TransactionalEmailResult> {
  const siteUrl = getPublicSiteUrl(params.requestOrigin);
  const timestamp = new Date().toISOString();
  const nonce = crypto.randomBytes(6).toString("hex");

  const html = renderEditorialEmailLayout({
    title: "رسالة اختبار البريد",
    badgeText: "اختبار تقني • Resend",
    bodyHtml: `
      <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.5;color:#76232C;font-weight:800;">
        تم التحقق من جاهزية البريد الصادر
      </h1>
      <p style="margin:0 0 16px 0;font-size:15px;line-height:1.9;color:#282421;">
        هذه رسالة اختبار واحدة أُرسلت من نظام البريد في <strong>${OFFICIAL_SITE_NAME}</strong> للتأكد من صحة الإعدادات وتنسيق اللغة العربية من اليمين إلى اليسار (RTL).
      </p>
      <p style="margin:0 0 20px 0;font-size:13px;color:#5E5750;" dir="ltr">
        Timestamp: ${escapeHtml(timestamp)}<br />
        Site: ${escapeHtml(siteUrl)}
      </p>`,
    footerHtml: `<div>رسالة اختبار إدارية مرسلة لمستلم واحد مصرح به فقط.</div>`,
  });

  const text = [
    `${OFFICIAL_SITE_NAME} — رسالة اختبار البريد`,
    "تم التحقق من جاهزية إرسال البريد الصادر.",
    `Timestamp: ${timestamp}`,
    `Site: ${siteUrl}`,
  ].join("\n");

  return sendTransactionalEmail(
    {
      to: params.to,
      subject: `اختبار البريد الإلكتروني — ${OFFICIAL_SITE_NAME}`,
      html,
      text,
      idempotencyKey: `admin-test:${nonce}`,
      tags: [{ name: "type", value: "admin_test" }],
    },
    deps
  );
}

export async function notifyActiveSubscribersForItem(
  item: NotificationTargetItem,
  opts: { triggeredBy?: number; requestOrigin?: string } = {},
  deps: EmailSendDeps = {}
): Promise<NotificationOutcome> {
  if (isVercelWithoutPersistentDb()) {
    return {
      triggered: false,
      status: "skipped",
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      message: "تم النشر دون إرسال إشعارات لعدم اتصال قاعدة البيانات الدائمة.",
    };
  }

  const now = new Date().toISOString();
  const siteUrl = getPublicSiteUrl(opts.requestOrigin);
  const categoryLabel =
    item.itemType === "book" ? "المؤلفات" : getCategoryLabel(item.category);
  const itemPath =
    item.itemType === "book"
      ? `/books/${encodeURIComponent(item.slug)}`
      : `/articles/${encodeURIComponent(item.slug)}`;
  const itemUrl = `${siteUrl}${itemPath}`;

  try {
    const activeSubscribers = await getActiveSubscribersForNotification();

    // Exclude any email already successfully notified for this exact item
    const alreadySentRows = await dbAll<{ recipient_email: string }>(
      `SELECT recipient_email FROM notification_deliveries
       WHERE item_type = ? AND item_id = ? AND status = 'sent'`,
      [item.itemType, item.itemId]
    );
    const alreadySentSet = new Set(
      alreadySentRows.map((r) => r.recipient_email.toLowerCase())
    );
    const pendingRecipients = activeSubscribers.filter(
      (s) => !alreadySentSet.has(s.email.toLowerCase())
    );

    const transport = deps.transport ?? resolveEmailTransportConfig();

    if (!transport.enabled) {
      await dbInsert(
        `INSERT INTO notification_campaigns (
          item_type, item_id, item_title, item_slug, category, provider, status,
          total_recipients, sent_count, failed_count, error_summary, triggered_by, created_at
        ) VALUES (?, ?, ?, ?, ?, 'not_configured', 'skipped', ?, 0, 0, ?, ?, ?)`,
        [
          item.itemType,
          item.itemId,
          item.title,
          item.slug,
          categoryLabel,
          pendingRecipients.length,
          transport.reason,
          opts.triggeredBy ?? null,
          now,
        ]
      );
      return {
        triggered: false,
        status: "skipped",
        totalRecipients: pendingRecipients.length,
        sentCount: 0,
        failedCount: 0,
        message:
          "تم النشر بنجاح، وإرسال الإشعارات البريدية معطّل بأمان لحين استكمال تهيئة خادم البريد.",
      };
    }

    if (pendingRecipients.length === 0) {
      await dbInsert(
        `INSERT INTO notification_campaigns (
          item_type, item_id, item_title, item_slug, category, provider, status,
          total_recipients, sent_count, failed_count, error_summary, triggered_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'skipped', 0, 0, 0, ?, ?, ?)`,
        [
          item.itemType,
          item.itemId,
          item.title,
          item.slug,
          categoryLabel,
          transport.mode,
          activeSubscribers.length === 0
            ? "لا يوجد مشتركون نشطون حالياً."
            : "تم إشعار جميع المشتركين النشطين مسبقاً.",
          opts.triggeredBy ?? null,
          now,
        ]
      );
      return {
        triggered: false,
        status: "skipped",
        totalRecipients: 0,
        sentCount: 0,
        failedCount: 0,
        message: "تم النشر بنجاح (لا يوجد مشتركون جدد لإشعارهم).",
      };
    }

    const campaignInsert = await dbInsert(
      `INSERT INTO notification_campaigns (
        item_type, item_id, item_title, item_slug, category, provider, status,
        total_recipients, sent_count, failed_count, error_summary, triggered_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'partial', ?, 0, 0, '', ?, ?)`,
      [
        item.itemType,
        item.itemId,
        item.title,
        item.slug,
        categoryLabel,
        transport.mode,
        pendingRecipients.length,
        opts.triggeredBy ?? null,
        now,
      ]
    );
    const campaignId = campaignInsert.lastInsertId;

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const sub of pendingRecipients) {
      const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(
        sub.unsubscribeToken
      )}`;
      const html = buildPublicationEmailHtml({
        item,
        itemUrl,
        unsubscribeUrl,
        categoryLabel,
      });
      const text = buildPublicationEmailText({
        item,
        itemUrl,
        unsubscribeUrl,
        categoryLabel,
      });
      const emailDigest = crypto
        .createHash("sha256")
        .update(normalizeEmail(sub.email))
        .digest("hex")
        .slice(0, 16);

      const res = await sendTransactionalEmail(
        {
          to: sub.email,
          subject: `إصدار جديد في ${OFFICIAL_SITE_NAME}: ${item.title}`,
          html,
          text,
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
          idempotencyKey: `pub-notify:${item.itemType}:${item.itemId}:${emailDigest}`,
          tags: [
            { name: "type", value: "publication_notification" },
            { name: "item_type", value: item.itemType },
          ],
        },
        { ...deps, transport }
      );

      if (res.status === "sent") {
        sentCount += 1;
        await dbRun(
          `INSERT INTO notification_deliveries (
            campaign_id, subscriber_id, recipient_email, item_type, item_id,
            provider_message_id, status, error_message, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'sent', '', ?)
          ON CONFLICT(item_type, item_id, recipient_email) DO UPDATE SET
            campaign_id = excluded.campaign_id,
            provider_message_id = excluded.provider_message_id,
            status = 'sent',
            error_message = '',
            created_at = excluded.created_at`,
          [
            campaignId,
            sub.id,
            sub.email,
            item.itemType,
            item.itemId,
            res.messageId,
            new Date().toISOString(),
          ]
        );
      } else {
        failedCount += 1;
        const safeErr = sanitizeEmailLogMessage(
          res.errorMessage || "فشل الاتصال بمزود البريد"
        );
        errors.push(safeErr);
        await dbRun(
          `INSERT INTO notification_deliveries (
            campaign_id, subscriber_id, recipient_email, item_type, item_id,
            provider_message_id, status, error_message, created_at
          ) VALUES (?, ?, ?, ?, ?, NULL, 'failed', ?, ?)
          ON CONFLICT(item_type, item_id, recipient_email) DO UPDATE SET
            campaign_id = excluded.campaign_id,
            status = 'failed',
            error_message = excluded.error_message,
            created_at = excluded.created_at`,
          [
            campaignId,
            sub.id,
            sub.email,
            item.itemType,
            item.itemId,
            safeErr,
            new Date().toISOString(),
          ]
        );
      }
    }

    const finalStatus: NotificationOutcome["status"] =
      sentCount > 0 && failedCount === 0
        ? "sent"
        : sentCount > 0
          ? "partial"
          : "failed";
    const errorSummary = errors.slice(0, 3).join(" | ");

    await dbRun(
      `UPDATE notification_campaigns
       SET status = ?, sent_count = ?, failed_count = ?, error_summary = ?
       WHERE id = ?`,
      [finalStatus, sentCount, failedCount, errorSummary, campaignId]
    );

    if (sentCount > 0) {
      const targetTable = item.itemType === "book" ? "books" : "publications";
      await dbRun(
        `UPDATE ${targetTable}
         SET notification_sent_at = COALESCE(notification_sent_at, ?),
             notification_count = notification_count + ?
         WHERE id = ?`,
        [now, sentCount, item.itemId]
      );
    }

    return {
      triggered: sentCount > 0,
      status: finalStatus,
      totalRecipients: pendingRecipients.length,
      sentCount,
      failedCount,
      message:
        finalStatus === "sent"
          ? `تم النشر وإرسال إشعار بريد إلكتروني إلى ${sentCount} مشتركاً.`
          : finalStatus === "partial"
            ? `تم النشر وإرسال الإشعار إلى ${sentCount} مشتركاً، وتعذر الإرسال إلى ${failedCount}.`
            : "تم النشر بنجاح، لكن تعذر إرسال إشعارات البريد الإلكتروني مؤقتاً.",
    };
  } catch (err) {
    console.error(
      `[EMAIL] notification workflow error: ${sanitizeEmailLogMessage(err)}`
    );
    return {
      triggered: false,
      status: "failed",
      totalRecipients: 0,
      sentCount: 0,
      failedCount: 0,
      message: "تم النشر بنجاح، مع تعذر تنفيذ إرسال الإشعارات البريدية.",
    };
  }
}
