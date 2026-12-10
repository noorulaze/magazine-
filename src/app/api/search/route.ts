import { NextResponse } from "next/server";
import { queryPublications, searchAllPublic } from "@/lib/queries";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";

  if (category) {
    const res = await queryPublications({
      category: category === "all" ? undefined : category,
      page: 1,
      pageSize: 6,
    });
    return NextResponse.json({ publications: res.items, books: [] });
  }

  const results = await searchAllPublic(q);
  return NextResponse.json(results);
}
