import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getBooks } from "@/lib/queries";
import { slugifyArabicOrLatin } from "@/lib/format";

async function makeUniqueBookSlug(base: string): Promise<string> {
  const db = await getDb();
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = db
      .prepare("SELECT id FROM books WHERE slug = ? LIMIT 1")
      .get(candidate) as { id: number } | undefined;
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${slugifyArabicOrLatin(base)}-${suffix}`;
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }
  const items = await getBooks({ includeDrafts: true, limit: 100 });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body?.title ?? "").trim();
    const author = String(body?.author ?? "").trim();
    const shortDescription = String(body?.shortDescription ?? "").trim();
    const fullDescription = String(body?.fullDescription ?? shortDescription).trim();
    const coverImage = String(body?.coverImage ?? "/images/cover-poetry.jpg").trim();
    const publicationYear = String(body?.publicationYear ?? "").trim();
    const publisher = String(body?.publisher ?? "").trim();
    const pagesCount = String(body?.pagesCount ?? "").trim();
    const edition = String(body?.edition ?? "").trim();
    const isbn = String(body?.isbn ?? "").trim();
    const status = body?.status === "draft" ? "draft" : "published";
    const featured = body?.featured !== undefined ? (body.featured ? 1 : 0) : 1;
    const publishedAt =
      String(body?.publishedAt ?? "").trim() ||
      new Date().toISOString().slice(0, 10);

    const toc = Array.isArray(body?.toc)
      ? body.toc.map((t: unknown) => String(t).trim()).filter(Boolean)
      : String(body?.toc ?? "")
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean);

    if (!title || !author || !shortDescription) {
      return NextResponse.json(
        { error: "عنوان الكتاب والمؤلف والوصف المختصر حقول مطلوبة." },
        { status: 400 }
      );
    }

    const db = await getDb();
    await ensureSeeded();
    const slug = await makeUniqueBookSlug(String(body?.slug || title));
    const now = new Date().toISOString();

    const info = db
      .prepare(
        `INSERT INTO books (
          title, slug, author, short_description, full_description, cover_image,
          publication_year, publisher, pages_count, edition, isbn, toc_json,
          featured, status, published_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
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
        now
      );

    return NextResponse.json({
      ok: true,
      id: Number(info.lastInsertRowid),
      slug,
    });
  } catch {
    return NextResponse.json({ error: "تعذر حفظ الكتاب." }, { status: 500 });
  }
}
