import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getInfrastructureStatus, PersistenceUnavailableError } from "@/lib/db";
import {
  getAdminStats,
  getNotificationCampaigns,
  getRecentSubscribers,
  queryPublications,
} from "@/lib/queries";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const [stats, recentPubsRes, recentSubscribers, campaigns] = await Promise.all([
      getAdminStats(),
      queryPublications({ status: "all", page: 1, pageSize: 6 }),
      getRecentSubscribers(6),
      getNotificationCampaigns(20),
    ]);

    return NextResponse.json({
      stats,
      recentPublications: recentPubsRes.items,
      recentSubscribers,
      campaigns,
      infrastructure: getInfrastructureStatus(),
    });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحميل بيانات لوحة التحكم." },
      { status: 500 }
    );
  }
}
