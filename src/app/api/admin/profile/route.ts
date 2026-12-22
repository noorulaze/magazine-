import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  assertPersistentWritesReady,
  dbRun,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getScholarProfile } from "@/lib/queries";
import { invalidatePublicArchiveCache } from "@/lib/public-cache";
import {
  getClientIp,
  isValidEmail,
  normalizeEmail,
  verifySameOrigin,
} from "@/lib/security";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const profile = await getScholarProfile();
  return NextResponse.json({ profile });
}

export async function PUT(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    await assertPersistentWritesReady();
    const body = await req.json();
    const existing = await getScholarProfile();
    await ensureSeeded();

    const rawContactEmail =
      body?.contactEmail !== undefined
        ? normalizeEmail(body.contactEmail)
        : existing.contactEmail;
    if (rawContactEmail && !isValidEmail(rawContactEmail)) {
      return NextResponse.json(
        { error: "يرجى إدخال بريد إلكتروني رسمي صحيح للتواصل." },
        { status: 400 }
      );
    }

    const milestones = Array.isArray(body?.milestones)
      ? body.milestones
      : existing.milestones;

    await dbRun(
      `UPDATE scholar_profile SET
        name = ?, title = ?, tagline = ?, portrait_url = ?,
        short_bio = ?, education = ?, literary_contributions = ?,
        intellectual_journey = ?, milestones_json = ?,
        social_x = ?, social_instagram = ?, social_facebook = ?,
        social_telegram = ?, contact_email = ?, updated_at = ?
       WHERE id = 1`,
      [
        String(body?.name ?? existing.name).trim(),
        String(body?.title ?? existing.title).trim(),
        String(body?.tagline ?? existing.tagline).trim(),
        String(body?.portraitUrl ?? existing.portraitUrl).trim(),
        String(body?.shortBio ?? existing.shortBio).trim(),
        String(body?.education ?? existing.education).trim(),
        String(
          body?.literaryContributions ?? existing.literaryContributions
        ).trim(),
        String(body?.intellectualJourney ?? existing.intellectualJourney).trim(),
        JSON.stringify(milestones),
        String(body?.socialX ?? existing.socialX).trim(),
        String(body?.socialInstagram ?? existing.socialInstagram).trim(),
        String(body?.socialFacebook ?? existing.socialFacebook).trim(),
        String(body?.socialTelegram ?? existing.socialTelegram).trim(),
        rawContactEmail,
        new Date().toISOString(),
      ]
    );

    invalidatePublicArchiveCache();
    revalidatePath("/");
    revalidatePath("/about");

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "profile.update",
      targetType: "scholar_profile",
      targetId: 1,
      summary: "تحديث السيرة التعريفية وبيانات المنصة",
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحديث بيانات المنصة." },
      { status: 500 }
    );
  }
}
