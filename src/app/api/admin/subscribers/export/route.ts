import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { PersistenceUnavailableError } from "@/lib/db";
import { querySubscribers } from "@/lib/queries";
import { sanitizeCsvCell } from "@/lib/security";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const rawStatus = searchParams.get("status") || "all";
  const status =
    rawStatus === "active" || rawStatus === "unsubscribed" ? rawStatus : "all";

  try {
    const { items } = await querySubscribers({ status });
    const header = [
      sanitizeCsvCell("البريد الإلكتروني"),
      sanitizeCsvCell("الحالة"),
      sanitizeCsvCell("تاريخ الاشتراك"),
      sanitizeCsvCell("تاريخ إلغاء الاشتراك"),
    ].join(",");

    const rows = items.map((s) =>
      [
        sanitizeCsvCell(s.email),
        sanitizeCsvCell(s.status === "active" ? "نشط" : "ملغى"),
        sanitizeCsvCell(s.subscribedAt),
        sanitizeCsvCell(s.unsubscribedAt || ""),
      ].join(",")
    );

    const csvBody = `\uFEFF${[header, ...rows].join("\r\n")}`;

    return new NextResponse(csvBody, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="malabar-subscribers.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تصدير قائمة المشتركين." },
      { status: 500 }
    );
  }
}
