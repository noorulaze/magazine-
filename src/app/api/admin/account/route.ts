import { NextResponse } from "next/server";
import { hashPassword, requireAdmin, verifyPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body?.currentPassword ?? "");
    const newPassword = String(body?.newPassword ?? "");

    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "يجب أن تتكون كلمة المرور الجديدة من ٨ أحرف على الأقل." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await ensureSeeded();
    const user = db
      .prepare("SELECT id, password_hash FROM users WHERE id = ? LIMIT 1")
      .get(admin.userId) as { id: number; password_hash: string } | undefined;

    if (!user || !verifyPassword(currentPassword, user.password_hash)) {
      return NextResponse.json(
        { error: "كلمة المرور الحالية غير صحيحة." },
        { status: 400 }
      );
    }

    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
      hashPassword(newPassword),
      admin.userId
    );

    return NextResponse.json({
      ok: true,
      message: "تم تحديث كلمة المرور بنجاح.",
    });
  } catch {
    return NextResponse.json(
      { error: "تعذر تحديث كلمة المرور." },
      { status: 500 }
    );
  }
}
