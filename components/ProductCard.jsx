"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import { HeartIcon } from "@/components/Icons";
import { discountPct, img, inr, minPrice } from "@/lib/format";

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist } = useStore();
  const v = minPrice(product);
  const pct = discountPct(v.price, v.compareAtPrice);
  const soldOut = !product.variants?.some((x) => x.available);
  const liked = wishlist.includes(String(product._id));

  return (
    <div className="pcard">
      <button
        className={`heart ${liked ? "on" : ""}`}
        onClick={() => toggleWishlist(String(product._id))}
        aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={liked}
      >
        <HeartIcon />
      </button>
      <Link href={`/product/${product.slug}`}>
        <div className="pcard-img">
          {product.badge && <span className="badge">{product.badge.toUpperCase()}</span>}
          {soldOut && <div className="soldout">Sold Out</div>}
          <img src={img(product.images?.[0], 500)} alt={product.title} loading="lazy" />
        </div>
        <div className="pcard-body">
          <div className="pcard-title" title={product.title}>{product.title}</div>
          <div className="row" style={{ gap: 0, flexWrap: "wrap" }}>
            <span className="price">{inr(v.price)}</span>
            {pct > 0 && <><span className="mrp">{inr(v.compareAtPrice)}</span><span className="off">{pct}% OFF</span></>}
          </div>
          {product.reviewCount > 0 && (
            <div className="row mt-8" style={{ gap: 6 }}>
              <span className="rating">★ {product.rating}</span>
              <span className="small muted">({product.reviewCount} reviews)</span>
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
