import nodemailer from "nodemailer";
import { Resend } from "resend";
import {
  getCategoryLabel,
  OFFICIAL_CONTACT_EMAIL,
  OFFICIAL_SITE_NAME,
} from "./constants";
import { dbAll, dbInsert, dbRun, isVercelWithoutPersistentDb } from "./db";
import { getActiveSubscribersForNotification } from "./queries";
import { escapeHtml } from "./security";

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
      replyTo: string;
    };

export function resolveEmailTransportConfig(): EmailTransportConfig {
  const replyTo = process.env.EMAIL_REPLY_TO?.trim() || OFFICIAL_CONTACT_EMAIL;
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

  if (provider === "gmail_smtp") {
    const user = process.env.GMAIL_SMTP_USER?.trim() || "";
    const appPassword = process.env.GMAIL_APP_PASSWORD?.trim() || "";
    if (!user || !appPassword) {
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

  if (provider === "resend") {
    const apiKey = process.env.RESEND_API_KEY?.trim() || "";
    const from = process.env.EMAIL_FROM?.trim() || "";
    const lowerFrom = from.toLowerCase();
    const isVerifiedCustomSender =
      Boolean(from) &&
      !lowerFrom.endsWith("@gmail.com") &&
      !lowerFrom.endsWith("@resend.dev") &&
      !lowerFrom.includes("onboarding@resend.dev");
    if (!apiKey || !isVerifiedCustomSender) {
      return {
        enabled: false,
        mode: "disabled",
        reason:
          "إعداد Resend يتطلب مفتاح API ونطاق إرسال مخصّص موثّق (لا يقبل @gmail.com مباشرة).",
        replyTo,
      };
    }
    return {
      enabled: true,
      mode: "resend",
      apiKey,
      from,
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

function buildEmailHtml(params: {
  item: NotificationTargetItem;
  itemUrl: string;
  unsubscribeUrl: string;
  categoryLabel: string;
}): string {
  const { item, itemUrl, unsubscribeUrl, categoryLabel } = params;
  const safeTitle = escapeHtml(item.title);
  const safeDesc = escapeHtml(item.description);
  const safeCat = escapeHtml(categoryLabel);
  const safeAuthor = escapeHtml(item.authorName || "مجلة مليبار الرقمية");
  const actionLabel =
    item.itemType === "book" ? "استعرض الكتاب في المكتبة" : "اقرأ المادة كاملة";

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — مجلة مليبار الرقمية</title>
</head>
<body style="margin:0;padding:0;background-color:#FAF6EF;color:#282421;font-family:'Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FAF6EF;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFDF9;border:1px solid #D5BE94;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#76232C;padding:24px 28px;border-bottom:3px solid #B89554;text-align:right;">
              <div style="font-size:26px;font-weight:800;color:#FAF6EF;line-height:1.2;">مجلة مليبار الرقمية</div>
              <div style="font-size:12px;color:#EFE2D1;margin-top:4px;">أرشيف رقمي للمعرفة والأدب والبحوث والإسهامات الفكرية</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;text-align:right;">
              <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#244C3B;color:#FAF6EF;font-size:12px;font-weight:700;margin-bottom:14px;">
                إصدار جديد • ${safeCat}
              </div>
              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.5;color:#76232C;font-weight:800;">
                ${safeTitle}
              </h1>
              <p style="margin:0 0 14px 0;font-size:13px;color:#77716A;">
                بقلم: ${safeAuthor}
              </p>
              <p style="margin:0 0 24px 0;font-size:16px;line-height:1.85;color:#282421;">
                ${safeDesc}
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-radius:999px;background-color:#76232C;">
                    <a href="${escapeHtml(itemUrl)}" style="display:inline-block;padding:13px 26px;color:#FAF6EF;font-size:14px;font-weight:700;text-decoration:none;border-radius:999px;">
                      ${actionLabel} ←
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#EFE2D1;padding:18px 28px;border-top:1px solid #D5BE94;text-align:right;font-size:12px;line-height:1.8;color:#5E5750;">
              <div>تصلكم هذه الرسالة لاشتراككم في النشرة البريدية لموقع <strong>مجلة مليبار الرقمية</strong>.</div>
              <div style="margin-top:6px;">
                <a href="${escapeHtml(unsubscribeUrl)}" style="color:#76232C;font-weight:700;text-decoration:underline;">
                  إلغاء الاشتراك من النشرة البريدية
                </a>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmailText(params: {
  item: NotificationTargetItem;
  itemUrl: string;
  unsubscribeUrl: string;
  categoryLabel: string;
}): string {
  const { item, itemUrl, unsubscribeUrl, categoryLabel } = params;
  return [
    `مجلة مليبار الرقمية — إصدار جديد (${categoryLabel})`,
    "",
    item.title,
    `بقلم: ${item.authorName || "مجلة مليبار الرقمية"}`,
    "",
    item.description,
    "",
    `للقراءة والمطالعة: ${itemUrl}`,
    "",
    "---",
    `لإلغاء الاشتراك من النشرة البريدية: ${unsubscribeUrl}`,
  ].join("\n");
}

export async function notifyActiveSubscribersForItem(
  item: NotificationTargetItem,
  opts: { triggeredBy?: number; requestOrigin?: string } = {}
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

    const transport = resolveEmailTransportConfig();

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

    const smtpTransporter =
      transport.mode === "gmail_smtp"
        ? nodemailer.createTransport({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: {
              user: transport.user,
              pass: transport.appPassword,
            },
          })
        : null;
    const resendClient =
      transport.mode === "resend" ? new Resend(transport.apiKey) : null;

    let sentCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const sub of pendingRecipients) {
      const unsubscribeUrl = `${siteUrl}/unsubscribe?token=${encodeURIComponent(
        sub.unsubscribeToken
      )}`;
      const html = buildEmailHtml({
        item,
        itemUrl,
        unsubscribeUrl,
        categoryLabel,
      });
      const text = buildEmailText({
        item,
        itemUrl,
        unsubscribeUrl,
        categoryLabel,
      });

      try {
        let messageId: string | null = null;
        if (transport.mode === "gmail_smtp" && smtpTransporter) {
          const info = await smtpTransporter.sendMail({
            from: `"${OFFICIAL_SITE_NAME}" <${transport.user}>`,
            to: sub.email,
            replyTo: transport.replyTo,
            subject: `إصدار جديد في مجلة مليبار الرقمية: ${item.title}`,
            html,
            text,
            headers: {
              "List-Unsubscribe": `<${unsubscribeUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          });
          messageId = info.messageId ?? null;
        } else if (transport.mode === "resend" && resendClient) {
          const res = await resendClient.emails.send({
            from: transport.from,
            to: [sub.email],
            subject: `إصدار جديد في مجلة مليبار الرقمية: ${item.title}`,
            html,
            text,
            replyTo: transport.replyTo,
            headers: {
              "List-Unsubscribe": `<${unsubscribeUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          });
          if (res.error) {
            throw new Error(res.error.message || "خطأ من مزود البريد");
          }
          messageId = res.data?.id ?? null;
        }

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
            messageId,
            new Date().toISOString(),
          ]
        );
      } catch (err) {
        failedCount += 1;
        const errMsg = err instanceof Error ? err.message : "فشل الاتصال بمزود البريد";
        errors.push(errMsg);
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
            errMsg,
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
    console.error("Notification workflow error:", err);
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
