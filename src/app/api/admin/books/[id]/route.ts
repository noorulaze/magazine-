import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  assertPersistentWritesReady,
  dbGet,
  dbRun,
  PersistenceUnavailableError,
  recordAuditLog,
  sqlBool,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getBookById } from "@/lib/queries";
import { notifyActiveSubscribersForItem } from "@/lib/email";
import { slugifyArabicOrLatin } from "@/lib/format";
import { invalidatePublicArchiveCache } from "@/lib/public-cache";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "معرّف غير صالح." }, { status: 400 });
  }
  const item = await getBookById(numericId);
  if (!item) {
    return NextResponse.json({ error: "الكتاب غير موجود." }, { status: 404 });
  }
  return NextResponse.json({ item });
}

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

  const { id } = await context.params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json({ error: "معرّف غير صالح." }, { status: 400 });
  }
  const existing = await getBookById(numericId);
  if (!existing) {
    return NextResponse.json({ error: "الكتاب غير موجود." }, { status: 404 });
  }

  try {
    await assertPersistentWritesReady();
    const body = await req.json();
    await ensureSeeded();

    const title =
      body?.title !== undefined ? String(body.title).trim() : existing.title;
    const author =
      body?.author !== undefined ? String(body.author).trim() : existing.author;
    const shortDescription =
      body?.shortDescription !== undefined
        ? String(body.shortDescription).trim()
        : existing.shortDescription;
    const fullDescription =
      body?.fullDescription !== undefined
        ? String(body.fullDescription).trim()
        : existing.fullDescription;
    const coverImage =
      body?.coverImage !== undefined
        ? String(body.coverImage).trim()
        : existing.coverImage;
    const publicationYear =
      body?.publicationYear !== undefined
        ? String(body.publicationYear).trim()
        : existing.publicationYear;
    const publisher =
      body?.publisher !== undefined
        ? String(body.publisher).trim()
        : existing.publisher;
    const pagesCount =
      body?.pagesCount !== undefined
        ? String(body.pagesCount).trim()
        : existing.pagesCount;
    const edition =
      body?.edition !== undefined
        ? String(body.edition).trim()
        : existing.edition;
    const isbn =
      body?.isbn !== undefined ? String(body.isbn).trim() : existing.isbn;
    const status =
      body?.status !== undefined
        ? body.status === "draft"
          ? "draft"
          : "published"
        : existing.status;
    const featured = sqlBool(
      body?.featured !== undefined ? Boolean(body.featured) : existing.featured
    );
    const publishedAt =
      body?.publishedAt !== undefined
        ? String(body.publishedAt).trim() || existing.publishedAt
        : existing.publishedAt;
    const sendNotification = Boolean(body?.sendNotification);

    const toc =
      body?.toc !== undefined
        ? Array.isArray(body.toc)
          ? body.toc.map((t: unknown) => String(t).trim()).filter(Boolean)
          : String(body.toc)
              .split("\n")
              .map((t) => t.trim())
              .filter(Boolean)
        : existing.toc;

    if (!title || !author || !shortDescription) {
      return NextResponse.json(
        { error: "عنوان الكتاب والمؤلف والوصف المختصر حقول مطلوبة." },
        { status: 400 }
      );
    }

    let slug = body?.slug ? slugifyArabicOrLatin(String(body.slug)) : existing.slug;
    const clash = await dbGet<{ id: number | string }>(
      "SELECT id FROM books WHERE slug = ? AND id != ? LIMIT 1",
      [slug, numericId]
    );
    if (clash) {
      slug = `${slug}-${numericId}`;
    }

    const now = new Date().toISOString();
    await dbRun(
      `UPDATE books SET
        title = ?, slug = ?, author = ?, short_description = ?, full_description = ?,
        cover_image = ?, publication_year = ?, publisher = ?, pages_count = ?,
        edition = ?, isbn = ?, toc_json = ?, featured = ?, status = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        title,
        slug,
        author,
        shortDescription,
        fullDescription,
        coverImage || "/images/cover-poetry.jpg",
        publicationYear,
        publisher,
        pagesCount,
        edition,
        isbn,
        JSON.stringify(toc),
        featured,
        status,
        publishedAt,
        now,
        numericId,
      ]
    );

    const isInitialDraftPublish =
      existing.status === "draft" &&
      status === "published" &&
      !existing.notificationSentAt;

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action:
        existing.status !== status
          ? status === "published"
            ? "book.publish"
            : "book.unpublish"
          : "book.update",
      targetType: "book",
      targetId: numericId,
      summary: `تحديث كتاب: ${title}`,
      metadata: { slug, previousStatus: existing.status, status },
      ipAddress: getClientIp(req),
    });

    let notification = null;
    if (isInitialDraftPublish && sendNotification) {
      const requestOrigin = req.headers.get("origin") || undefined;
      notification = await notifyActiveSubscribersForItem(
        {
          itemType: "book",
          itemId: numericId,
          title,
          slug,
          category: "books",
          description: shortDescription,
          coverImage: coverImage || "/images/cover-poetry.jpg",
          authorName: author,
        },
        { triggeredBy: admin.userId, requestOrigin }
      );
    }

    invalidatePublicArchiveCache();
    revalidatePath("/");
    revalidatePath("/books");
    revalidatePath(`/books/${existing.slug}`);
    revalidatePath(`/books/${slug}`);

    return NextResponse.json({ ok: true, id: numericId, slug, notification });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر تحديث الكتاب." }, { status: 500 });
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
    const existing = await getBookById(numericId);
    if (!existing) {
      return NextResponse.json({ error: "الكتاب غير موجود." }, { status: 404 });
    }
    await ensureSeeded();
    await dbRun("DELETE FROM books WHERE id = ?", [numericId]);

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "book.delete",
      targetType: "book",
      targetId: numericId,
      summary: `حذف كتاب: ${existing.title}`,
      metadata: { slug: existing.slug },
      ipAddress: getClientIp(req),
    });

    invalidatePublicArchiveCache();
    revalidatePath("/");
    revalidatePath("/books");
    revalidatePath(`/books/${existing.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر حذف الكتاب." }, { status: 500 });
  }
}
