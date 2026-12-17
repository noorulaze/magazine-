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
import { getPublicationById } from "@/lib/queries";
import { isValidCategory } from "@/lib/constants";
import { notifyActiveSubscribersForItem } from "@/lib/email";
import { estimateReadingMinutes, slugifyArabicOrLatin } from "@/lib/format";
import { invalidatePublicArchiveCache } from "@/lib/public-cache";
import { sanitizeEditorialHtml } from "@/lib/html-sanitizer";
import {
  getClientIp,
  hasMeaningfulHtmlContent,
  verifySameOrigin,
} from "@/lib/security";

async function makeUniqueSlug(base: string, excludeId: number): Promise<string> {
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = await dbGet<{ id: number | string }>(
      "SELECT id FROM publications WHERE slug = ? AND id != ? LIMIT 1",
      [candidate, excludeId]
    );
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${slugifyArabicOrLatin(base)}-${suffix}`;
  }
}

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
  const item = await getPublicationById(numericId);
  if (!item) {
    return NextResponse.json({ error: "غير موجود" }, { status: 404 });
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
  const existing = await getPublicationById(numericId);
  if (!existing) {
    return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
  }

  try {
    await assertPersistentWritesReady();

    const body = await req.json();
    const title =
      body?.title !== undefined ? String(body.title).trim() : existing.title;
    const category =
      body?.category !== undefined ? String(body.category).trim() : existing.category;
    const excerpt =
      body?.excerpt !== undefined ? String(body.excerpt).trim() : existing.excerpt;
    const contentHtml =
      body?.contentHtml !== undefined
        ? sanitizeEditorialHtml(String(body.contentHtml).trim())
        : existing.contentHtml;
    const coverImage =
      body?.coverImage !== undefined
        ? String(body.coverImage).trim()
        : existing.coverImage;
    const authorName =
      body?.authorName !== undefined
        ? String(body.authorName).trim()
        : existing.authorName;
    const status =
      body?.status !== undefined
        ? body.status === "draft"
          ? "draft"
          : "published"
        : existing.status;
    const featured = sqlBool(
      body?.featured !== undefined ? Boolean(body.featured) : existing.featured
    );
    const heroFeatured = sqlBool(
      body?.heroFeatured !== undefined
        ? Boolean(body.heroFeatured)
        : existing.heroFeatured
    );
    const bookId =
      body?.bookId !== undefined
        ? body.bookId
          ? Number(body.bookId)
          : null
        : existing.bookId;
    const publishedAt =
      body?.publishedAt !== undefined
        ? String(body.publishedAt).trim() || existing.publishedAt
        : existing.publishedAt;
    const sendNotification = Boolean(body?.sendNotification);

    const tags =
      body?.tags !== undefined
        ? Array.isArray(body.tags)
          ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
          : String(body.tags)
              .split(/[,،]/)
              .map((t) => t.trim())
              .filter(Boolean)
        : existing.tags;

    if (!title || !excerpt || !hasMeaningfulHtmlContent(contentHtml)) {
      return NextResponse.json(
        { error: "العنوان والملخص والمحتوى حقول مطلوبة." },
        { status: 400 }
      );
    }

    const categoryInputProvided = body?.category !== undefined;
    if (categoryInputProvided && !isValidCategory(category)) {
      return NextResponse.json({ error: "التصنيف غير صالح." }, { status: 400 });
    }

    const slugBase =
      body?.slug !== undefined && String(body.slug).trim()
        ? String(body.slug).trim()
        : existing.slug;
    const slug = await makeUniqueSlug(slugBase, numericId);
    const readingMinutes = estimateReadingMinutes(contentHtml);
    const now = new Date().toISOString();

    await ensureSeeded();
    await dbRun(
      `UPDATE publications SET
        title = ?, slug = ?, category = ?, excerpt = ?, content_html = ?,
        cover_image = ?, author_name = ?, tags_json = ?, status = ?,
        featured = ?, hero_featured = ?, reading_minutes = ?, book_id = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?`,
      [
        title,
        slug,
        category,
        excerpt,
        contentHtml,
        coverImage || "/images/archive-library.jpg",
        authorName,
        JSON.stringify(tags),
        status,
        featured,
        heroFeatured,
        readingMinutes,
        bookId,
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
            ? "publication.publish"
            : "publication.unpublish"
          : "publication.update",
      targetType: "publication",
      targetId: numericId,
      summary: `تحديث منشور: ${title}`,
      metadata: { slug, category, previousStatus: existing.status, status },
      ipAddress: getClientIp(req),
    });

    let notification = null;
    if (isInitialDraftPublish && sendNotification) {
      const requestOrigin = req.headers.get("origin") || undefined;
      notification = await notifyActiveSubscribersForItem(
        {
          itemType: "publication",
          itemId: numericId,
          title,
          slug,
          category,
          description: excerpt,
          coverImage: coverImage || "/images/archive-library.jpg",
          authorName,
        },
        { triggeredBy: admin.userId, requestOrigin }
      );
    }

    invalidatePublicArchiveCache();
    revalidatePath("/");
    revalidatePath("/archive");
    revalidatePath("/articles");
    revalidatePath("/poetry");
    revalidatePath("/research");
    revalidatePath("/books");
    revalidatePath(`/articles/${existing.slug}`);
    revalidatePath(`/articles/${slug}`);

    return NextResponse.json({ ok: true, id: numericId, slug, notification });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر تحديث المنشور." }, { status: 500 });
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
    const existing = await getPublicationById(numericId);
    if (!existing) {
      return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
    }
    await ensureSeeded();
    await dbRun("DELETE FROM publications WHERE id = ?", [numericId]);

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: "publication.delete",
      targetType: "publication",
      targetId: numericId,
      summary: `حذف منشور: ${existing.title}`,
      metadata: { slug: existing.slug },
      ipAddress: getClientIp(req),
    });

    invalidatePublicArchiveCache();
    revalidatePath("/");
    revalidatePath("/archive");
    revalidatePath("/articles");
    revalidatePath("/poetry");
    revalidatePath("/research");
    revalidatePath("/books");
    revalidatePath(`/articles/${existing.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json({ error: "تعذر حذف المنشور." }, { status: 500 });
  }
}
