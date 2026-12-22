import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { PersistenceUnavailableError } from "@/lib/db";
import { queryContactMessages } from "@/lib/queries";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const rawStatus = searchParams.get("status") || "all";
  const status =
    rawStatus === "new" || rawStatus === "read" || rawStatus === "archived"
      ? rawStatus
      : "all";

  try {
    const result = await queryContactMessages({ status, search: q });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحميل رسائل التواصل." },
      { status: 500 }
    );
  }
}
