import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  assertPersistentWritesReady,
  checkRateLimit,
  dbGet,
  dbInsert,
  dbRun,
  PersistenceUnavailableError,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { sendSubscriptionConfirmationEmail } from "@/lib/email";
import {
  getClientIp,
  isAdminShortcutInput,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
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
    const rawEmail = String(body?.email ?? "");

    // Discreet admin shortcut: never stores in subscribers, never authenticates automatically
    if (isAdminShortcutInput(rawEmail)) {
      return NextResponse.json({
        ok: true,
        redirect: "/admin/login",
      });
    }

    const ip = getClientIp(req);
    const rate = await checkRateLimit(`subscribe:${ip}`, 15, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "تم إرسال محاولات متعددة، يرجى الانتظار قليلاً قبل المحاولة مجدداً." },
        { status: 429 }
      );
    }

    const email = normalizeEmail(rawEmail);
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "يرجى إدخال عنوان بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }

    await assertPersistentWritesReady();
    await ensureSeeded();

    const existing = await dbGet<{
      id: number | string;
      status: string;
      unsubscribe_token: string;
    }>(
      "SELECT id, status, unsubscribe_token FROM subscribers WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    const now = new Date().toISOString();

    if (existing) {
      if (existing.status === "active") {
        return NextResponse.json(
          {
            error: "هذا البريد الإلكتروني مشترك بالفعل في نشرة مجلة مليبار الرقمية البريدية.",
            alreadySubscribed: true,
          },
          { status: 409 }
        );
      }

      const token =
        existing.unsubscribe_token || crypto.randomBytes(24).toString("hex");
      await dbRun(
        `UPDATE subscribers
         SET status = 'active',
             unsubscribe_token = ?,
             subscribed_at = ?,
             unsubscribed_at = NULL,
             updated_at = ?
         WHERE id = ?`,
        [token, now, now, Number(existing.id)]
      );

      const confirmation = await sendSubscriptionConfirmationEmail({
        email,
        unsubscribeToken: token,
        requestOrigin: req.headers.get("origin") || undefined,
        isReactivation: true,
      }).catch(() => ({ status: "failed" as const }));

      return NextResponse.json({
        ok: true,
        confirmationEmailSent: confirmation.status === "sent",
        message: "تمت إعادة تفعيل اشتراكك في نشرة مجلة مليبار الرقمية البريدية بنجاح.",
      });
    }

    const unsubscribeToken = crypto.randomBytes(24).toString("hex");
    await dbInsert(
      `INSERT INTO subscribers (
        name, email, status, unsubscribe_token, subscribed_at, unsubscribed_at, created_at, updated_at
      ) VALUES ('', ?, 'active', ?, ?, NULL, ?, ?)`,
      [email, unsubscribeToken, now, now, now]
    );

    const confirmation = await sendSubscriptionConfirmationEmail({
      email,
      unsubscribeToken,
      requestOrigin: req.headers.get("origin") || undefined,
      isReactivation: false,
    }).catch(() => ({ status: "failed" as const }));

    return NextResponse.json(
      {
        ok: true,
        confirmationEmailSent: confirmation.status === "sent",
        message: "تم تسجيل اشتراكك في نشرة مجلة مليبار الرقمية البريدية بنجاح.",
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        {
          error:
            "خدمة الاشتراك غير متصلة بقاعدة البيانات حالياً، سيتم تفعيلها في المرحلة القادمة.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { error: "تعذر إتمام الاشتراك، يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}
