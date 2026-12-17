import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { PersistenceUnavailableError } from "@/lib/db";
import { querySubscribers } from "@/lib/queries";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const rawStatus = searchParams.get("status") || "all";
  const status =
    rawStatus === "active" || rawStatus === "unsubscribed" ? rawStatus : "all";

  try {
    const result = await querySubscribers({ search: q, status });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحميل قائمة المشتركين." },
      { status: 500 }
    );
  }
}
