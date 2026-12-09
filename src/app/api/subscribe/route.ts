import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "يرجى إدخال الاسم والبريد الإلكتروني بشكل صحيح." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await ensureSeeded();
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO subscribers (name, email, created_at)
       VALUES (?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET name = excluded.name`
    ).run(name, email, now);

    return NextResponse.json({
      ok: true,
      message: "تم تسجيل اشتراكك في نشرة الإرشاد الأدبية بنجاح.",
    });
  } catch {
    return NextResponse.json(
      { error: "تعذر إتمام الاشتراك، يرجى المحاولة لاحقاً." },
      { status: 500 }
    );
  }
}
