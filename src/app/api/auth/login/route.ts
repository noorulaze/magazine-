import { NextResponse } from "next/server";
import {
  checkRateLimit,
  dbGet,
  dbInsert,
  dbRun,
  isPreviewReadOnlyDemoMode,
  isVercelWithoutPersistentDb,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import {
  getEnvAdminConfig,
  hashPassword,
  resolveAdminDisplayEmail,
  setSessionCookie,
  verifyEnvAdminCredentials,
  verifyPassword,
} from "@/lib/auth";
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
    return NextResponse.json(
      { error: "صيغة الطلب غير صالحة." },
      { status: 400 }
    );
  }

  const identifier = String(body?.username ?? body?.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body?.password ?? "");

  if (!identifier || !password) {
    return NextResponse.json(
      { error: "يرجى إدخال اسم المستخدم وكلمة المرور." },
      { status: 400 }
    );
  }

  // Never allow special entry identifier as a password bypass
  if (password.trim().toLowerCase() === "admin123") {
    return NextResponse.json(
      { error: "بيانات الدخول غير صحيحة." },
      { status: 401 }
    );
  }

  const envCfg = getEnvAdminConfig();

  try {
    if (isVercelWithoutPersistentDb()) {
      if (isPreviewReadOnlyDemoMode()) {
        return NextResponse.json(
          {
            error: "لوحة الإدارة غير متاحة مؤقتاً في بيئة المعاينة الحالية.",
          },
          { status: 503 }
        );
      }

      if (!envCfg.configured) {
        return NextResponse.json(
          {
            error:
              "لم يتم إعداد كلمة مرور المشرف على الخادم بعد. يرجى ضبط ADMIN_PASSWORD_HASH في متغيرات البيئة.",
          },
          { status: 503 }
        );
      }

      const envAuth = verifyEnvAdminCredentials(identifier, password);
      if (!envAuth.valid) {
        return NextResponse.json(
          { error: "بيانات الدخول غير صحيحة." },
          { status: 401 }
        );
      }

      const sessionUser = {
        userId: 1,
        email: envCfg.primaryEmail,
        name: "مدير الأرشيف",
        role: "admin",
      };
      await setSessionCookie(sessionUser);
      return NextResponse.json({ ok: true, user: sessionUser });
    }

    await ensureSeeded();

    const [fpRow, overrideRow, adminCountRow] = await Promise.all([
      dbGet<{ value: string }>(
        "SELECT value FROM app_settings WHERE key = 'admin_env_fingerprint' LIMIT 1"
      ),
      dbGet<{ value: string }>(
        "SELECT value FROM app_settings WHERE key = 'admin_password_overridden' LIMIT 1"
      ),
      dbGet<{ c: number | string }>(
        "SELECT COUNT(*) as c FROM users WHERE role = 'admin'"
      ),
    ]);

    const hasDbAdmins = Number(adminCountRow?.c ?? 0) > 0;
    const envRotated =
      envCfg.configured && fpRow?.value !== envCfg.fingerprint;
    const useDbOverride = overrideRow?.value === "1" && !envRotated;

    if (!envCfg.configured && !hasDbAdmins) {
      return NextResponse.json(
        {
          error:
            "لم يتم إعداد كلمة مرور المشرف على الخادم بعد. يرجى ضبط ADMIN_PASSWORD_HASH في متغيرات البيئة.",
        },
        { status: 503 }
      );
    }

    if (envCfg.configured && !useDbOverride) {
      const envAuth = verifyEnvAdminCredentials(identifier, password);
      if (!envAuth.valid) {
        return NextResponse.json(
          { error: "بيانات الدخول غير صحيحة." },
          { status: 401 }
        );
      }

      const storedHash = envCfg.passwordHash || hashPassword(password);
      const now = new Date().toISOString();
      const existingAdmin = await dbGet<{
        id: number | string;
        email: string;
        name: string;
      }>(
        "SELECT id, email, name FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1"
      );

      let userId: number;
      let displayName = "مدير الأرشيف";
      let displayEmail = envCfg.primaryEmail;

      if (existingAdmin) {
        userId = Number(existingAdmin.id);
        displayName = existingAdmin.name || displayName;
        displayEmail = resolveAdminDisplayEmail(
          existingAdmin.email,
          envCfg.primaryEmail,
          envCfg.username
        );
        // Preserve existing administrator email without overwriting it with transition username admin123
        await dbRun("UPDATE users SET password_hash = ? WHERE id = ?", [
          storedHash,
          userId,
        ]);
      } else {
        const inserted = await dbInsert(
          `INSERT INTO users (email, name, password_hash, role, created_at)
           VALUES (?, ?, ?, 'admin', ?)`,
          [envCfg.primaryEmail, displayName, storedHash, now]
        );
        userId = inserted.lastInsertId;
      }

      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ('admin_env_fingerprint', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [envCfg.fingerprint, now]
      );
      await dbRun("DELETE FROM app_settings WHERE key = 'admin_password_overridden'");

      const sessionUser = {
        userId,
        email: displayEmail,
        name: displayName,
        role: "admin",
      };
      await setSessionCookie(sessionUser);
      await recordAuditLog({
        actorUserId: userId,
        actorEmail: sessionUser.email,
        action: "auth.login",
        targetType: "user",
        targetId: userId,
        summary: "تسجيل دخول المشرف بنجاح",
        ipAddress: ip,
      });
      return NextResponse.json({
        ok: true,
        user: {
          id: sessionUser.userId,
          email: sessionUser.email,
          name: sessionUser.name,
          role: sessionUser.role,
        },
      });
    }

    let user = await dbGet<{
      id: number | string;
      email: string;
      name: string;
      password_hash: string;
      role: string;
    }>(
      "SELECT id, email, name, password_hash, role FROM users WHERE LOWER(email) = ? LIMIT 1",
      [identifier]
    );

    if (
      !user &&
      (identifier === envCfg.primaryEmail || identifier === envCfg.username)
    ) {
      user = await dbGet<{
        id: number | string;
        email: string;
        name: string;
        password_hash: string;
        role: string;
      }>(
        "SELECT id, email, name, password_hash, role FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1"
      );
    }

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

    const dbSessionEmail = resolveAdminDisplayEmail(
      user.email,
      envCfg.primaryEmail,
      envCfg.username
    );

    await setSessionCookie({
      userId: Number(user.id),
      email: dbSessionEmail,
      name: user.name,
      role: user.role,
    });

    await recordAuditLog({
      actorUserId: Number(user.id),
      actorEmail: dbSessionEmail,
      action: "auth.login",
      targetType: "user",
      targetId: Number(user.id),
      summary: "تسجيل دخول المشرف بنجاح",
      ipAddress: ip,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: Number(user.id),
        email: dbSessionEmail,
        name: user.name,
        role: user.role,
      },
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "حدث خطأ أثناء تسجيل الدخول." },
      { status: 500 }
    );
  }
}
