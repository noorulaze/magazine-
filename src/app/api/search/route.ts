import { NextResponse } from "next/server";
import { queryPublications, searchAllPublic } from "@/lib/queries";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const headers = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
  };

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
}
