import { notFound } from "next/navigation";
import Carousel from "@/components/Carousel";
import ProductCard from "@/components/ProductCard";
import ProductView from "@/components/ProductView";
import { getProduct, getSettings } from "@/lib/catalog";

export async function generateMetadata({ params }) {
  const data = await getProduct(decodeURIComponent((await params).slug));
  return { title: data ? data.product.title : "Product not found" };
}

export default async function ProductPage({ params }) {
  const data = await getProduct(decodeURIComponent((await params).slug));
  if (!data) notFound();
  const { product, reviews, related, collections } = data;
  const settings = await getSettings();
  return (
    <div className="container">
      <ProductView product={product} reviews={reviews} collections={collections} freeShippingAbove={settings.freeShippingAbove || 0} />
      {related.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="section-head"><h2>You May Also Like</h2></div>
          <Carousel label="products">{related.map((p) => <ProductCard key={p._id} product={p} />)}</Carousel>
        </section>
      )}
    </div>
  );
}
