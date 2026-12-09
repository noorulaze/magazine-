import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getPublicationById } from "@/lib/queries";
import { isValidCategory } from "@/lib/constants";
import { estimateReadingMinutes, slugifyArabicOrLatin } from "@/lib/format";

async function makeUniqueSlug(base: string, excludeId: number): Promise<string> {
  const db = await getDb();
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = db
      .prepare("SELECT id FROM publications WHERE slug = ? AND id != ? LIMIT 1")
      .get(candidate, excludeId) as { id: number } | undefined;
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
  const item = await getPublicationById(Number(id));
  if (!item) {
    return NextResponse.json({ error: "غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const numericId = Number(id);
  const existing = await getPublicationById(numericId);
  if (!existing) {
    return NextResponse.json({ error: "المنشور غير موجود." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const title =
      body?.title !== undefined ? String(body.title).trim() : existing.title;
    const category =
      body?.category !== undefined ? String(body.category).trim() : existing.category;
    const excerpt =
      body?.excerpt !== undefined ? String(body.excerpt).trim() : existing.excerpt;
    const contentHtml =
      body?.contentHtml !== undefined
        ? String(body.contentHtml).trim()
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
    const featured =
      body?.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0;
    const heroFeatured =
      body?.heroFeatured !== undefined
        ? body.heroFeatured
          ? 1
          : 0
        : existing.heroFeatured
          ? 1
          : 0;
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

    const tags =
      body?.tags !== undefined
        ? Array.isArray(body.tags)
          ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
          : String(body.tags)
              .split(/[,،]/)
              .map((t) => t.trim())
              .filter(Boolean)
        : existing.tags;

    if (!isValidCategory(category)) {
      return NextResponse.json({ error: "التصنيف غير صالح." }, { status: 400 });
    }

    const slugBase =
      body?.slug !== undefined && String(body.slug).trim()
        ? String(body.slug).trim()
        : existing.slug;
    const slug = await makeUniqueSlug(slugBase, numericId);
    const readingMinutes = estimateReadingMinutes(contentHtml);
    const now = new Date().toISOString();

    const db = await getDb();
    await ensureSeeded();
    db.prepare(
      `UPDATE publications SET
        title = ?, slug = ?, category = ?, excerpt = ?, content_html = ?,
        cover_image = ?, author_name = ?, tags_json = ?, status = ?,
        featured = ?, hero_featured = ?, reading_minutes = ?, book_id = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(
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
      numericId
    );

    return NextResponse.json({ ok: true, id: numericId, slug });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث المنشور." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = await getDb();
  await ensureSeeded();
  db.prepare("DELETE FROM publications WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
