import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { PersistenceUnavailableError } from "@/lib/db";
import { getNotificationCampaigns } from "@/lib/queries";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  try {
    const items = await getNotificationCampaigns(50);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحميل سجل الإشعارات." },
      { status: 500 }
    );
  }
}
