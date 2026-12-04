import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Listing from "@/components/Listing";
import { getCollection, getMenu, getPriceBounds, queryProducts } from "@/lib/catalog";
import { img } from "@/lib/format";

export async function generateMetadata({ params }) {
  const c = await getCollection(decodeURIComponent((await params).slug));
  return { title: c ? c.title : "Not found" };
}

export default async function CollectionPage({ params, searchParams }) {
  const slug = decodeURIComponent((await params).slug);
  const sp = await searchParams;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const [result, bounds, menu] = await Promise.all([
    queryProducts({
      collection: slug,
      sort: sp.sort || "featured",
      min: sp.min,
      max: sp.max,
      inStock: sp.instock === "1",
      page: Math.max(1, parseInt(sp.page, 10) || 1),
    }),
    getPriceBounds(slug),
    getMenu(),
  ]);

  return (
    <div className="container">
      <div className="breadcrumb"><Link href="/">Home</Link> / {collection.title}</div>
      <Suspense>
        <Listing
          title={collection.title}
          description={collection.description}
          result={result}
          bounds={bounds}
          activeSlug={slug}
          bubbles={menu.map((c) => ({ slug: c.slug, title: c.title, image: img(c.image, 200) }))}
        />
      </Suspense>
    </div>
  );
}
