import { NextResponse } from "next/server";
import { PersistenceUnavailableError } from "@/lib/db";
import { queryPublications, searchAllPublic } from "@/lib/queries";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const headers = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
  };

  try {
    if (category) {
      const res = await queryPublications({
        category: category === "all" ? undefined : category,
        page: 1,
        pageSize: 6,
        summaryOnly: true,
      });
      return NextResponse.json({ publications: res.items, books: [] }, { headers });
    }

    const results = await searchAllPublic(q);
    return NextResponse.json(results, { headers });
  } catch (err) {
    if (err instanceof PersistenceUnavailableError) {
      return NextResponse.json(
        { error: err.message },
        { status: 503, headers: { "Cache-Control": "no-store" } }
      );
    }
    return NextResponse.json(
      { error: "تعذر تنفيذ البحث حالياً." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
