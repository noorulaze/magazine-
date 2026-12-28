import { NextResponse } from "next/server";
import {
  assertPersistentWritesReady,
  checkRateLimit,
  dbGet,
  dbRun,
  PersistenceUnavailableError,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  getClientIp,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/security";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = await checkRateLimit(`unsubscribe:${ip}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "تم إرسال طلبات كثيرة، يرجى المحاولة لاحقاً." },
      { status: 429 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    let token = searchParams.get("token")?.trim() || "";
    let emailRaw = "";

    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      if (!verifySameOrigin(req)) {
        return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
      }
      const body = await req.json().catch(() => ({}));
      if (body?.token) token = String(body.token).trim();
      if (body?.email) emailRaw = String(body.email);
    }

    await assertPersistentWritesReady();
    await ensureSeeded();
    const now = new Date().toISOString();

    if (token) {
      const sub = await dbGet<{
        id: number | string;
        email: string;
        status: string;
      }>(
        "SELECT id, email, status FROM subscribers WHERE unsubscribe_token = ? LIMIT 1",
        [token]
      );

      if (!sub) {
        return NextResponse.json(
          { error: "رابط إلغاء الاشتراك غير صالح أو منتهي الصلاحية." },
          { status: 404 }
        );
      }

      if (sub.status !== "unsubscribed") {
        await dbRun(
          `UPDATE subscribers
           SET status = 'unsubscribed', unsubscribed_at = ?, updated_at = ?
           WHERE id = ?`,
          [now, now, Number(sub.id)]
        );
      }

      return NextResponse.json({
        ok: true,
        maskedEmail: maskEmail(sub.email),
        message: "تم إلغاء اشتراكك في نشرة مجلة مليبار الرقمية البريدية بنجاح.",
      });
    }

    const email = normalizeEmail(emailRaw);
    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: "يرجى إدخال عنوان بريد إلكتروني صحيح." },
        { status: 400 }
      );
    }

    const existing = await dbGet<{ id: number | string; status: string }>(
      "SELECT id, status FROM subscribers WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    if (existing && existing.status !== "unsubscribed") {
      await dbRun(
        `UPDATE subscribers
         SET status = 'unsubscribed', unsubscribed_at = ?, updated_at = ?
         WHERE id = ?`,
        [now, now, Number(existing.id)]
      );
    }

    // Do not leak subscriber existence to anonymous callers
    return NextResponse.json({
      ok: true,
      message:
        "إذا كان هذا البريد مسجلاً في قائمتنا، فقد تم إلغاء اشتراكه بنجاح.",
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تنفيذ طلب إلغاء الاشتراك، يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}
