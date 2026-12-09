import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getScholarProfile } from "@/lib/queries";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const profile = await getScholarProfile();
  return NextResponse.json({ profile });
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const existing = await getScholarProfile();
    const db = await getDb();
    await ensureSeeded();

    const milestones = Array.isArray(body?.milestones)
      ? body.milestones
      : existing.milestones;

    db.prepare(
      `UPDATE scholar_profile SET
        name = ?, title = ?, tagline = ?, portrait_url = ?,
        short_bio = ?, education = ?, literary_contributions = ?,
        intellectual_journey = ?, milestones_json = ?,
        social_x = ?, social_instagram = ?, social_facebook = ?,
        social_telegram = ?, contact_email = ?, updated_at = ?
       WHERE id = 1`
    ).run(
      String(body?.name ?? existing.name).trim(),
      String(body?.title ?? existing.title).trim(),
      String(body?.tagline ?? existing.tagline).trim(),
      String(body?.portraitUrl ?? existing.portraitUrl).trim(),
      String(body?.shortBio ?? existing.shortBio).trim(),
      String(body?.education ?? existing.education).trim(),
      String(body?.literaryContributions ?? existing.literaryContributions).trim(),
      String(body?.intellectualJourney ?? existing.intellectualJourney).trim(),
      JSON.stringify(milestones),
      String(body?.socialX ?? existing.socialX).trim(),
      String(body?.socialInstagram ?? existing.socialInstagram).trim(),
      String(body?.socialFacebook ?? existing.socialFacebook).trim(),
      String(body?.socialTelegram ?? existing.socialTelegram).trim(),
      String(body?.contactEmail ?? existing.contactEmail).trim(),
      new Date().toISOString()
    );

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "تعذر تحديث السيرة الذاتية." },
      { status: 500 }
    );
  }
}
