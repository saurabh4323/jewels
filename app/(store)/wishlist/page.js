"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import AccountShell from "@/components/AccountShell";
import ProductCard from "@/components/ProductCard";
import { api, useStore } from "@/components/StoreProvider";

export default function WishlistPage() {
  const { wishlist } = useStore();
  const [products, setProducts] = useState(null);

  useEffect(() => {
    api("/api/account/wishlist").then((d) => setProducts(d.products)).catch(() => setProducts([]));
  }, []);

  const visible = (products || []).filter((p) => wishlist.includes(String(p._id)));
  return (
    <AccountShell title="My Wishlist">
      {products === null && <p className="muted">Loading…</p>}
      {products && visible.length === 0 && (
        <div className="card empty">
          <p>Your wishlist is empty. Tap the ♡ on any product to save it here.</p>
          <Link href="/collections/all" className="btn">Explore Products</Link>
        </div>
      )}
      <div className="grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {visible.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </AccountShell>
  );
}
