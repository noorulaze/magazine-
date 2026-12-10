import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getNotificationCampaigns } from "@/lib/queries";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const items = await getNotificationCampaigns(50);
  return NextResponse.json({ items });
}
