import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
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

  const result = await querySubscribers({ search: q, status });
  return NextResponse.json(result);
}
