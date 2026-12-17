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
import { getBooks } from "@/lib/queries";
import { notifyActiveSubscribersForItem } from "@/lib/email";
import { slugifyArabicOrLatin } from "@/lib/format";
import { invalidatePublicArchiveCache } from "@/lib/public-cache";
import { getClientIp, verifySameOrigin } from "@/lib/security";

async function makeUniqueBookSlug(base: string): Promise<string> {
  let candidate = slugifyArabicOrLatin(base);
  let suffix = 1;
  while (true) {
    const existing = await dbGet<{ id: number | string }>(
      "SELECT id FROM books WHERE slug = ? LIMIT 1",
      [candidate]
    );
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
    const author = String(body?.author ?? "").trim();
    const shortDescription = String(body?.shortDescription ?? "").trim();
    const fullDescription = String(
      body?.fullDescription ?? shortDescription
    ).trim();
    const coverImage = String(
      body?.coverImage ?? "/images/cover-poetry.jpg"
    ).trim();
    const publicationYear = String(body?.publicationYear ?? "").trim();
    const publisher = String(body?.publisher ?? "").trim();
    const pagesCount = String(body?.pagesCount ?? "").trim();
    const edition = String(body?.edition ?? "").trim();
    const isbn = String(body?.isbn ?? "").trim();
    const status = body?.status === "draft" ? "draft" : "published";
    const featured = sqlBool(
      body?.featured !== undefined ? Boolean(body.featured) : true
    );
    const sendNotification = Boolean(body?.sendNotification);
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

    await ensureSeeded();
    const slug = await makeUniqueBookSlug(String(body?.slug || title));
    const now = new Date().toISOString();

    const info = await dbInsert(
      `INSERT INTO books (
        title, slug, author, short_description, full_description, cover_image,
        publication_year, publisher, pages_count, edition, isbn, toc_json,
        featured, status, published_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        now,
      ]
    );

    const newId = Number(info.lastInsertId);

    await recordAuditLog({
      actorUserId: admin.userId,
      actorEmail: admin.email,
      action: status === "published" ? "book.publish" : "book.create_draft",
      targetType: "book",
      targetId: newId,
      summary: `إضافة كتاب (${status}): ${title}`,
      metadata: { slug, status },
      ipAddress: getClientIp(req),
    });

    let notification = null;
    if (status === "published" && sendNotification) {
      const requestOrigin = req.headers.get("origin") || undefined;
      notification = await notifyActiveSubscribersForItem(
        {
          itemType: "book",
          itemId: newId,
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
    revalidatePath(`/books/${slug}`);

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
    return NextResponse.json({ error: "تعذر حفظ الكتاب." }, { status: 500 });
  }
}
