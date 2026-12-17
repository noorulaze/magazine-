import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import {
  assertPersistentWritesReady,
  dbGet,
  dbInsert,
  PersistenceUnavailableError,
  recordAuditLog,
  sqlBool,
} from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { queryPublications } from "@/lib/queries";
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

async function makeUniqueSlug(base: string, excludeId?: number): Promise<string> {
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = await dbGet<{ id: number | string }>(
      excludeId
        ? "SELECT id FROM publications WHERE slug = ? AND id != ? LIMIT 1"
        : "SELECT id FROM publications WHERE slug = ? LIMIT 1",
      excludeId ? [candidate, excludeId] : [candidate]
    );
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${slugifyArabicOrLatin(base)}-${suffix}`;
  }
}

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category") || "all";
  const search = searchParams.get("q") || "";
  const statusParam = searchParams.get("status") || "all";
  const status =
    statusParam === "published" || statusParam === "draft" ? statusParam : "all";
  const page = Number(searchParams.get("page") || "1") || 1;
  const requestedSize = Number(searchParams.get("pageSize") || "50") || 50;
  const pageSize = Math.min(100, Math.max(1, requestedSize));

  const data = await queryPublications({
    category,
    search,
    status,
    page,
    pageSize,
  });

  return NextResponse.json(data);
}

export async function POST(req: Request) {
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
    const title = String(body?.title ?? "").trim();
    const category = String(body?.category ?? "articles").trim();
    const excerpt = String(body?.excerpt ?? "").trim();
    const contentHtml = sanitizeEditorialHtml(String(body?.contentHtml ?? "").trim());
    const coverImage = String(
      body?.coverImage ?? "/images/archive-library.jpg"
    ).trim();
    const authorName = String(body?.authorName ?? "قسم التحرير").trim();
    const status = body?.status === "draft" ? "draft" : "published";
    const featured = sqlBool(Boolean(body?.featured));
    const heroFeatured = sqlBool(Boolean(body?.heroFeatured));
    const bookId = body?.bookId ? Number(body.bookId) : null;
    const sendNotification = Boolean(body?.sendNotification);
    const publishedAt =
      String(body?.publishedAt ?? "").trim() ||
      new Date().toISOString().slice(0, 10);

    const tags = Array.isArray(body?.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : String(body?.tags ?? "")
          .split(/[,،]/)
          .map((t) => t.trim())
          .filter(Boolean);

    if (!title || !excerpt || !hasMeaningfulHtmlContent(contentHtml)) {
      return NextResponse.json(
        { error: "العنوان والملخص ومحتوى المقال حقول مطلوبة." },
        { status: 400 }
      );
    }

    if (!isValidCategory(category)) {
      return NextResponse.json({ error: "التصنيف غير صالح." }, { status: 400 });
    }

    await ensureSeeded();
    const slug = await makeUniqueSlug(String(body?.slug || title));
    const readingMinutes = estimateReadingMinutes(contentHtml);
    const now = new Date().toISOString();

    const info = await dbInsert(
      `INSERT INTO publications (
        title, slug, category, excerpt, content_html, cover_image, author_name,
        tags_json, status, featured, hero_featured, reading_minutes, book_id,
        published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        now,
      ]
    );

    const newId = Number(info.lastInsertId);

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: status === "published" ? "publication.publish" : "publication.create_draft",
      targetType: "publication",
      targetId: newId,
      summary: `إنشاء منشور (${status}): ${title}`,
      metadata: { slug, category, status, featured: Boolean(body?.featured), heroFeatured: Boolean(body?.heroFeatured) },
      ipAddress: getClientIp(req),
    });

    let notification = null;
    if (status === "published" && sendNotification) {
      const requestOrigin = req.headers.get("origin") || undefined;
      notification = await notifyActiveSubscribersForItem(
        {
          itemType: "publication",
          itemId: newId,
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
    revalidatePath(`/articles/${slug}`);

    return NextResponse.json(
      {
        ok: true,
        id: newId,
        slug,
        notification,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    console.error(err);
    return NextResponse.json(
      { error: "تعذر حفظ المنشور." },
      { status: 500 }
    );
  }
}
