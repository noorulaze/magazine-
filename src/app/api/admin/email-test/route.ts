import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { checkRateLimit, recordAuditLog } from "@/lib/db";
import {
  getEmailConfigDiagnostics,
  maskEmailForLog,
  sendAdminTestEmail,
} from "@/lib/email";
import {
  getClientIp,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/security";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  return NextResponse.json({ diagnostics: getEmailConfigDiagnostics() });
}

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`email_test:${admin.userId}:${ip}`, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "تم تجاوز الحد المسموح لاختبارات البريد. يرجى الانتظار قليلاً." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "صيغة الطلب غير صالحة." }, { status: 400 });
  }

  const rawTo = body?.to;
  if (Array.isArray(rawTo) || String(rawTo ?? "").includes(",") || String(rawTo ?? "").includes(";")) {
    return NextResponse.json(
      { error: "يُسمح بإرسال رسالة الاختبار إلى مستلم واحد مصرح به فقط." },
      { status: 400 }
    );
  }

  const to = normalizeEmail(rawTo);
  if (!isValidEmail(to)) {
    return NextResponse.json(
      { error: "يرجى إدخال عنوان بريد إلكتروني صحيح للمستلم." },
      { status: 400 }
    );
  }

  const result = await sendAdminTestEmail({
    to,
    requestOrigin: req.headers.get("origin") || undefined,
  });

  await recordAuditLog({
    actorUserId: admin.userId,
    actorEmail: admin.email,
    action: "email.test_send",
    targetType: "email",
    targetId: maskEmailForLog(to),
    summary: `اختبار إرسال البريد (${result.status}) عبر ${result.provider}`,
    metadata: {
      provider: result.provider,
      status: result.status,
      attempts: result.attempts,
      errorCode: result.errorCode ?? null,
    },
    ipAddress: ip,
  }).catch(() => {});

  if (result.status === "skipped") {
    return NextResponse.json(
      {
        ok: false,
        status: result.status,
        provider: result.provider,
        error: result.errorMessage || "إرسال البريد الإلكتروني معطّل حالياً.",
      },
      { status: 503 }
    );
  }

  if (result.status === "failed") {
    return NextResponse.json(
      {
        ok: false,
        status: result.status,
        provider: result.provider,
        errorCode: result.errorCode,
        error: result.errorMessage || "تعذر إرسال رسالة الاختبار.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    status: result.status,
    provider: result.provider,
    messageId: result.messageId,
    attempts: result.attempts,
  });
}
