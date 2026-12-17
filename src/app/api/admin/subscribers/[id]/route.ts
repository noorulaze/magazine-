import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  assertPersistentWritesReady,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import { deleteSubscriberById } from "@/lib/queries";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }

  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    await assertPersistentWritesReady();
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isFinite(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "معرف غير صالح." }, { status: 400 });
    }

    const removed = await deleteSubscriberById(numericId);
    if (!removed) {
      return NextResponse.json(
        { error: "المشترك غير موجود." },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "subscriber.delete",
      targetType: "subscriber",
      targetId: numericId,
      summary: `حذف مشترك رقم ${numericId}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر حذف المشترك." },
      { status: 500 }
    );
  }
}
