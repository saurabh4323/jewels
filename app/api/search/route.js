import { NextResponse } from "next/server";
import { queryProducts } from "@/lib/catalog";
import { clean } from "@/lib/auth";

// Lightweight search used by the header's live suggestions.
export async function GET(request) {
  const q = clean(request.nextUrl.searchParams.get("q") || "", 80);
  if (q.length < 2) return NextResponse.json({ items: [] });
  const { items, total } = await queryProducts({ q, limit: 6, sort: "bestselling" });
  return NextResponse.json({
    total,
    items: items.map((p) => ({ slug: p.slug, title: p.title, image: p.images[0], price: p.minPrice })),
  });
}
