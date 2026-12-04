import Link from "next/link";
import { Suspense } from "react";
import Listing from "@/components/Listing";
import { getPriceBounds, queryProducts } from "@/lib/catalog";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || "").trim().slice(0, 80);
  const [result, bounds] = await Promise.all([
    queryProducts({
      q,
      sort: sp.sort || "featured",
      min: sp.min,
      max: sp.max,
      inStock: sp.instock === "1",
      page: Math.max(1, parseInt(sp.page, 10) || 1),
    }),
    getPriceBounds(),
  ]);
  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / Search</div>
      <Suspense>
        <Listing title={q ? `Results for “${q}”` : "All Products"} result={result} bounds={bounds} />
      </Suspense>
    </div>
  );
}
