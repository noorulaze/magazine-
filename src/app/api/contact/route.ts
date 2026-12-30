import { NextResponse } from "next/server";
import {
  assertPersistentWritesReady,
  checkRateLimit,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import { OFFICIAL_CONTACT_EMAIL } from "@/lib/constants";
import { sendAdminContactNotificationEmail } from "@/lib/email";
import { ContactTableNotReadyError, insertContactMessage } from "@/lib/queries";
import {
  getClientIp,
  isValidEmail,
  normalizeEmail,
  sanitizePlainText,
  verifySameOrigin,
} from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "تم تجاوز الحد المسموح لعدد الرسائل المرسلة. يرجى المحاولة بعد قليل.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  try {
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "صيغة الطلب غير صالحة." },
        { status: 400 }
      );
    }

    // Silent honeypot rejection for automated spam bots
    const honeypot = String(body?.website ?? "").trim();
    if (honeypot) {
      return NextResponse.json(
        {
          ok: true,
          message: "تم استلام رسالتك بنجاح.",
        },
        { status: 201 }
      );
    }

    const senderName = sanitizePlainText(body?.name, 120);
    const senderEmail = normalizeEmail(body?.email);
    const subject = sanitizePlainText(body?.subject, 180);
    const message = sanitizePlainText(body?.message, 4000);

    if (senderName.length < 2) {
      return NextResponse.json(
        { error: "يرجى كتابة الاسم الكامل (حرفين على الأقل)." },
        { status: 400 }
      );
    }

    if (!isValidEmail(senderEmail)) {
      return NextResponse.json(
        { error: "يرجى إدخال عنوان بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }

    if (message.length < 10) {
      return NextResponse.json(
        { error: "يرجى كتابة نص الرسالة بشكل واضح (١٠ أحرف على الأقل)." },
        { status: 400 }
      );
    }

    await assertPersistentWritesReady();

    const messageId = await insertContactMessage({
      senderName,
      senderEmail,
      subject,
      message,
      ipAddress: ip,
    });

    await recordAuditLog({
      actorUserId: null,
      actorEmail: senderEmail,
      action: "contact.submit",
      targetType: "contact_message",
      targetId: messageId,
      summary: `استلام رسالة تواصل جديدة من: ${senderName}`,
      metadata: { hasSubject: Boolean(subject) },
      ipAddress: ip,
    });

    await sendAdminContactNotificationEmail({
      messageId,
      senderName,
      senderEmail,
      subject,
      message,
      requestOrigin: req.headers.get("origin") || undefined,
    }).catch(() => {});

    return NextResponse.json(
      {
        ok: true,
        id: messageId,
        message:
          "تم استلام رسالتك وحفظها بنجاح. سيطّلع عليها فريق مجلة مليبار الرقمية ويتواصل معك عند اللزوم.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ContactTableNotReadyError) {
      return NextResponse.json(
        {
          error: `نموذج التواصل قيد التهيئة على قاعدة البيانات حالياً. يمكنك مراسلتنا مباشرة على البريد الرسمي ${OFFICIAL_CONTACT_EMAIL}.`,
        },
        { status: 503 }
      );
    }
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        {
          error: `تعذر حفظ الرسالة حالياً لعدم اتصال قاعدة البيانات. يمكنك مراسلتنا مباشرة عبر ${OFFICIAL_CONTACT_EMAIL}.`,
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "تعذر إرسال الرسالة حالياً، يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}
