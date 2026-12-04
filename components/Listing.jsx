"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import ProductCard from "@/components/ProductCard";

const SORTS = [
  ["featured", "Recommended"],
  ["bestselling", "Popularity"],
  ["newest", "New Arrivals"],
  ["price-asc", "Price: Low to High"],
  ["price-desc", "Price: High to Low"],
  ["rating", "Top Rated"],
];
const PRICE_BANDS = [
  [0, 299, "Under ₹299"],
  [300, 599, "₹300 – ₹599"],
  [600, 999, "₹600 – ₹999"],
  [1000, 1999, "₹1,000 – ₹1,999"],
  [2000, "", "₹2,000 & above"],
];

export default function Listing({ title, description, result, bounds, bubbles = [], activeSlug }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [min, setMin] = useState(sp.get("min") || "");
  const [max, setMax] = useState(sp.get("max") || "");
  const [showFilters, setShowFilters] = useState(false);
  const activeCount = ["min", "max", "instock"].filter((k) => sp.get(k)).length;

  const go = (changes) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v === "" || v == null || v === false) p.delete(k);
      else p.set(k, String(v));
    }
    if (!("page" in changes)) p.delete("page");
    router.push(`${pathname}${p.toString() ? `?${p}` : ""}`);
  };
  const band = `${sp.get("min") || ""}-${sp.get("max") || ""}`;
  const pageHref = (n) => {
    const p = new URLSearchParams(sp.toString());
    p.set("page", n);
    return `${pathname}?${p}`;
  };

  return (
    <div className="listing">
      <aside className={`filters ${showFilters ? "open" : ""}`} aria-label="Filters">
        <div className="row between">
          <button type="button" className="filter-toggle" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
            <h3>Filter{activeCount ? ` (${activeCount})` : ""}</h3><span className="filter-caret">{showFilters ? "▴" : "▾"}</span>
          </button>
          {(sp.get("min") || sp.get("max") || sp.get("instock")) && (
            <button className="link small" onClick={() => { setMin(""); setMax(""); go({ min: "", max: "", instock: "" }); }}>Clear all</button>
          )}
        </div>
        <div className="filter-block">
          <b>Price</b>
          {PRICE_BANDS.map(([a, b, label]) => (
            <label key={label} className="check">
              <input type="radio" name="band" checked={band === `${a || ""}-${b}`} onChange={() => { setMin(a || ""); setMax(b); go({ min: a || "", max: b }); }} />
              {label}
            </label>
          ))}
          <form className="row mt-8" onSubmit={(e) => { e.preventDefault(); go({ min, max }); }}>
            <input className="input" style={{ padding: 8 }} inputMode="numeric" placeholder={`₹${bounds.min}`} value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} aria-label="Minimum price" />
            <input className="input" style={{ padding: 8 }} inputMode="numeric" placeholder={`₹${bounds.max}`} value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} aria-label="Maximum price" />
            <button className="btn btn-sm">Go</button>
          </form>
        </div>
        <div className="filter-block">
          <b>Availability</b>
          <label className="check">
            <input type="checkbox" checked={sp.get("instock") === "1"} onChange={(e) => go({ instock: e.target.checked ? 1 : "" })} />
            In stock only
          </label>
        </div>
      </aside>

      <div>
        <div className="list-head">
          <div>
            <h1 style={{ display: "inline" }}>{title}</h1>
            <span className="muted" style={{ marginLeft: 10 }}>{result.total} {result.total === 1 ? "Gift" : "Gifts"}</span>
          </div>
          <label className="row small">
            Sort by:
            <select className="select" style={{ width: 200 }} value={sp.get("sort") || "featured"} onChange={(e) => go({ sort: e.target.value === "featured" ? "" : e.target.value })}>
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>
        {description && <p className="muted" style={{ marginTop: -6 }}>{description}</p>}
        {bubbles.length > 0 && (
          <div className="bubbles">
            {bubbles.map((b) => (
              <Link key={b.slug} href={`/collections/${b.slug}`} className={`bubble ${b.slug === activeSlug ? "on" : ""}`}>
                <img src={b.image} alt="" loading="lazy" />
                {b.title}
              </Link>
            ))}
          </div>
        )}
        {result.items.length ? (
          <div className="grid">{result.items.map((p) => <ProductCard key={p._id} product={p} />)}</div>
        ) : (
          <div className="empty">
            <h3>No products found</h3>
            <p>Try removing a filter or searching for something else.</p>
            <Link href="/collections/all" className="btn mt-16">Browse all products</Link>
          </div>
        )}
        {result.pages > 1 && (
          <nav className="pager" aria-label="Pages">
            {result.page > 1 && <Link href={pageHref(result.page - 1)}>‹</Link>}
            {Array.from({ length: result.pages }, (_, i) => i + 1).map((n) =>
              n === result.page ? <span key={n} className="on" aria-current="page">{n}</span> : <Link key={n} href={pageHref(n)}>{n}</Link>
            )}
            {result.page < result.pages && <Link href={pageHref(result.page + 1)}>›</Link>}
          </nav>
        )}
      </div>
    </div>
  );
}
