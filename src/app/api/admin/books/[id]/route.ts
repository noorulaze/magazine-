import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getBookById } from "@/lib/queries";
import { slugifyArabicOrLatin } from "@/lib/format";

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
  const existing = await getBookById(numericId);
  if (!existing) {
    return NextResponse.json({ error: "الكتاب غير موجود." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const db = await getDb();
    await ensureSeeded();

    const title = body?.title !== undefined ? String(body.title).trim() : existing.title;
    const author = body?.author !== undefined ? String(body.author).trim() : existing.author;
    const shortDescription =
      body?.shortDescription !== undefined
        ? String(body.shortDescription).trim()
        : existing.shortDescription;
    const fullDescription =
      body?.fullDescription !== undefined
        ? String(body.fullDescription).trim()
        : existing.fullDescription;
    const coverImage =
      body?.coverImage !== undefined ? String(body.coverImage).trim() : existing.coverImage;
    const publicationYear =
      body?.publicationYear !== undefined
        ? String(body.publicationYear).trim()
        : existing.publicationYear;
    const publisher =
      body?.publisher !== undefined ? String(body.publisher).trim() : existing.publisher;
    const pagesCount =
      body?.pagesCount !== undefined ? String(body.pagesCount).trim() : existing.pagesCount;
    const edition =
      body?.edition !== undefined ? String(body.edition).trim() : existing.edition;
    const isbn = body?.isbn !== undefined ? String(body.isbn).trim() : existing.isbn;
    const status =
      body?.status !== undefined
        ? body.status === "draft"
          ? "draft"
          : "published"
        : existing.status;
    const featured =
      body?.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured ? 1 : 0;
    const publishedAt =
      body?.publishedAt !== undefined
        ? String(body.publishedAt).trim() || existing.publishedAt
        : existing.publishedAt;
    const toc =
      body?.toc !== undefined
        ? Array.isArray(body.toc)
          ? body.toc.map((t: unknown) => String(t).trim()).filter(Boolean)
          : String(body.toc)
              .split("\n")
              .map((t) => t.trim())
              .filter(Boolean)
        : existing.toc;

    let slug = body?.slug ? slugifyArabicOrLatin(String(body.slug)) : existing.slug;
    const clash = db
      .prepare("SELECT id FROM books WHERE slug = ? AND id != ? LIMIT 1")
      .get(slug, numericId) as { id: number } | undefined;
    if (clash) {
      slug = `${slug}-${numericId}`;
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE books SET
        title = ?, slug = ?, author = ?, short_description = ?, full_description = ?,
        cover_image = ?, publication_year = ?, publisher = ?, pages_count = ?,
        edition = ?, isbn = ?, toc_json = ?, featured = ?, status = ?,
        published_at = ?, updated_at = ?
       WHERE id = ?`
    ).run(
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
      numericId
    );

    return NextResponse.json({ ok: true, id: numericId, slug });
  } catch {
    return NextResponse.json({ error: "تعذر تحديث الكتاب." }, { status: 500 });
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
  db.prepare("DELETE FROM books WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
