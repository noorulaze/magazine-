import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  assertPersistentWritesReady,
  PersistenceUnavailableError,
  recordAuditLog,
} from "@/lib/db";
import {
  ContactTableNotReadyError,
  deleteContactMessageById,
  updateContactMessageById,
} from "@/lib/queries";
import type { ContactMessageStatus } from "@/lib/types";
import { getClientIp, sanitizePlainText, verifySameOrigin } from "@/lib/security";

export async function PATCH(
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
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "معرّف غير صالح." }, { status: 400 });
    }

    const body = await req.json();
    const rawStatus = body?.status !== undefined ? String(body.status) : undefined;
    let nextStatus: ContactMessageStatus | undefined;
    if (rawStatus !== undefined) {
      if (rawStatus === "new" || rawStatus === "read" || rawStatus === "archived") {
        nextStatus = rawStatus;
      } else {
        return NextResponse.json({ error: "حالة غير صالحة." }, { status: 400 });
      }
    }

    const adminNote =
      body?.adminNote !== undefined
        ? sanitizePlainText(body.adminNote, 1000)
        : undefined;

    const updated = await updateContactMessageById(numericId, {
      status: nextStatus,
      adminNote,
    });
    if (!updated) {
      return NextResponse.json({ error: "الرسالة غير موجودة." }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "contact.update",
      targetType: "contact_message",
      targetId: numericId,
      summary: `تحديث حالة رسالة تواصل رقم ${numericId}`,
      metadata: { status: updated.status },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true, item: updated });
  } catch (err) {
    if (err instanceof ContactTableNotReadyError || err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر تحديث الرسالة." },
      { status: 500 }
    );
  }
}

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
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return NextResponse.json({ error: "معرّف غير صالح." }, { status: 400 });
    }

    const removed = await deleteContactMessageById(numericId);
    if (!removed) {
      return NextResponse.json({ error: "الرسالة غير موجودة." }, { status: 404 });
    }

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "contact.delete",
      targetType: "contact_message",
      targetId: numericId,
      summary: `حذف رسالة تواصل رقم ${numericId}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof ContactTableNotReadyError || err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: "تعذر حذف الرسالة." },
      { status: 500 }
    );
  }
}
