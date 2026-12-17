import { NextResponse } from "next/server";
import {
  getEnvAdminConfig,
  hashPassword,
  requireAdmin,
  verifyPassword,
} from "@/lib/auth";
import {
  assertPersistentWritesReady,
  dbGet,
  dbRun,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    await assertPersistentWritesReady();
    const body = await req.json();
    const currentPassword = String(body?.currentPassword ?? "");
    const newPassword = String(body?.newPassword ?? "");

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "يجب أن تتكون كلمة المرور الجديدة من ٨ أحرف على الأقل." },
        { status: 400 }
      );
    }

    if (newPassword.trim().toLowerCase() === "admin123") {
      return NextResponse.json(
        { error: "لا يمكن تعيين كلمة مرور ضعيفة أو افتراضية." },
        { status: 400 }
      );
    }

    await ensureSeeded();
    const user = await dbGet<{ id: number | string; password_hash: string }>(
      "SELECT id, password_hash FROM users WHERE id = ? LIMIT 1",
      [admin.userId]
    );

    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return NextResponse.json(
        { error: "كلمة المرور الحالية غير صحيحة." },
        { status: 400 }
      );
    }

    await dbRun("UPDATE users SET password_hash = ? WHERE id = ?", [
      hashPassword(newPassword),
      admin.userId,
    ]);

    const now = new Date().toISOString();
    const envCfg = getEnvAdminConfig();
    await dbRun(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ('admin_password_overridden', '1', ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [now]
    );
    if (envCfg.configured) {
      await dbRun(
        `INSERT INTO app_settings (key, value, updated_at)
         VALUES ('admin_env_fingerprint', ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [envCfg.fingerprint, now]
      );
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "admin.password_change",
      targetType: "user",
      targetId: admin.userId,
      summary: "تغيير كلمة مرور المشرف",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      ok: true,
      message: "تم تحديث كلمة المرور بنجاح.",
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحديث كلمة المرور." },
      { status: 500 }
    );
  }
}
