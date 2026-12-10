import { NextResponse } from "next/server";
import {
  checkRateLimit,
  dbGet,
  isVercelWithoutPersistentDb,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rate = await checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "تم تجاوز الحد المسموح لمحاولات الدخول. يرجى الانتظار ١٥ دقيقة ثم المحاولة مجدداً.",
      },
      { status: 429 }
    );
  }

  if (isVercelWithoutPersistentDb()) {
    return NextResponse.json(
      {
        error:
          "يلزم ربط قاعدة بيانات PostgreSQL دائمة (DATABASE_URL) في بيئة الإنتاج لتسجيل الدخول وإدارة المحتوى.",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور." },
        { status: 400 }
      );
    }

    await ensureSeeded();

    const user = await dbGet<{
      id: number | string;
      email: string;
      name: string;
      password_hash: string;
      role: string;
    }>(
      "SELECT id, email, name, password_hash, role FROM users WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );

    if (
      !user ||
      user.role !== "admin" ||
      !verifyPassword(password, user.password_hash)
    ) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة." },
        { status: 401 }
      );
    }

    await setSessionCookie({
      userId: Number(user.id),
      email: user.email,
      name: user.name,
      role: user.role,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: Number(user.id),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "حدث خطأ أثناء تسجيل الدخول." },
      { status: 500 }
    );
  }
}
