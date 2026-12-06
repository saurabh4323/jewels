"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { BagIcon, HeartIcon } from "@/components/Icons";
import { discountPct, img, inr, minPrice } from "@/lib/format";

// One shared observer: cards fade up the first time they scroll into view.
let observer = null;
function reveal(el) {
  if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.classList.add("in");
    return () => {};
  }
  observer ||= new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); observer.unobserve(e.target); }
    }),
    { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
  );
  observer.observe(el);
  return () => observer.unobserve(el);
}

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [popped, setPopped] = useState(false);
  const v = minPrice(product);
  const pct = discountPct(v.price, v.compareAtPrice);
  const available = (product.variants || []).filter((x) => x.available);
  const soldOut = available.length === 0;
  const liked = wishlist.includes(String(product._id));
  const hover = product.images?.[1];
  const quickAdd = !soldOut && available.length === 1 && !product.personalizable;
  const href = `/product/${product.slug}`;

  useEffect(() => (ref.current ? reveal(ref.current) : undefined), []);

  const like = () => {
    setPopped(true);
    setTimeout(() => setPopped(false), 450);
    toggleWishlist(String(product._id));
  };
  const add = async () => {
    setBusy(true);
    await addToCart({ productId: product._id, variant: available[0].title, qty: 1 });
    setBusy(false);
  };

  return (
    <div className={`pcard ${soldOut ? "is-soldout" : ""}`} ref={ref}>
      <div className="pcard-media">
        <Link href={href} className="pcard-img" tabIndex={-1} aria-hidden="true">
          <img src={img(product.images?.[0], 600)} alt="" loading="lazy" className="img-main" />
          {hover && <img src={img(hover, 600)} alt="" loading="lazy" className="img-hover" />}
        </Link>
        <div className="pcard-tags">
          {product.badge && <span className="tag-badge">{product.badge}</span>}
          {pct > 0 && !soldOut && <span className="tag-off">−{pct}%</span>}
          {soldOut && <span className="tag-sold">Sold out</span>}
        </div>
        <button
          className={`heart ${liked ? "on" : ""} ${popped ? "pop" : ""}`}
          onClick={like}
          aria-label={liked ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={liked}
        >
          <HeartIcon width={17} height={17} />
        </button>
        {!soldOut && (
          quickAdd ? (
            <button className="pc-quick" onClick={add} disabled={busy}>
              <BagIcon width={16} height={16} />{busy ? "Adding…" : "Add to cart"}
            </button>
          ) : (
            <Link href={href} className="pc-quick">Choose options</Link>
          )
        )}
      </div>
      <Link href={href} className="pcard-body">
        <div className="pcard-title" title={product.title}>{product.title}</div>
        <div className="pcard-price">
          <span className="price">{inr(v.price)}</span>
          {pct > 0 && <span className="mrp">{inr(v.compareAtPrice)}</span>}
        </div>
        {product.reviewCount > 0 && (
          <div className="pcard-rating" aria-label={`Rated ${product.rating} out of 5`}>
            <span className="stars-row" style={{ "--r": product.rating }} aria-hidden="true" />
            <span>({product.reviewCount})</span>
          </div>
        )}
      </Link>
    </div>
  );
}
