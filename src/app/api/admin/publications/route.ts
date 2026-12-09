import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { queryPublications } from "@/lib/queries";
import { isValidCategory } from "@/lib/constants";
import { estimateReadingMinutes, slugifyArabicOrLatin } from "@/lib/format";

async function makeUniqueSlug(base: string, excludeId?: number): Promise<string> {
  const db = await getDb();
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = db
      .prepare(
        excludeId
          ? "SELECT id FROM publications WHERE slug = ? AND id != ? LIMIT 1"
          : "SELECT id FROM publications WHERE slug = ? LIMIT 1"
      )
      .get(...(excludeId ? [candidate, excludeId] : [candidate])) as
      | { id: number }
      | undefined;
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

  const data = await queryPublications({
    category,
    search,
    status,
    page,
    pageSize: 30,
  });

  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title ?? "").trim();
    const category = String(body?.category ?? "articles").trim();
    const excerpt = String(body?.excerpt ?? "").trim();
    const contentHtml = String(body?.contentHtml ?? "").trim();
    const coverImage = String(body?.coverImage ?? "/images/archive-library.jpg").trim();
    const authorName = String(body?.authorName ?? "الأستاذ عبد الرحمن المنصوري").trim();
    const status = body?.status === "draft" ? "draft" : "published";
    const featured = body?.featured ? 1 : 0;
    const heroFeatured = body?.heroFeatured ? 1 : 0;
    const bookId = body?.bookId ? Number(body.bookId) : null;
    const publishedAt =
      String(body?.publishedAt ?? "").trim() ||
      new Date().toISOString().slice(0, 10);

    const tags = Array.isArray(body?.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
      : String(body?.tags ?? "")
          .split(/[,،]/)
          .map((t) => t.trim())
          .filter(Boolean);

    if (!title || !excerpt || !contentHtml) {
      return NextResponse.json(
        { error: "العنوان والملخص ومحتوى المقال حقول مطلوبة." },
        { status: 400 }
      );
    }

    if (!isValidCategory(category)) {
      return NextResponse.json({ error: "التصنيف غير صالح." }, { status: 400 });
    }

    const db = await getDb();
    await ensureSeeded();
    const slug = await makeUniqueSlug(String(body?.slug || title));
    const readingMinutes = estimateReadingMinutes(contentHtml);
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO publications (
          title, slug, category, excerpt, content_html, cover_image, author_name,
          tags_json, status, featured, hero_featured, reading_minutes, book_id,
          published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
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
        now
      );

    return NextResponse.json({
      ok: true,
      id: Number(info.lastInsertRowid),
      slug,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "تعذر حفظ المنشور." },
      { status: 500 }
    );
  }
}
