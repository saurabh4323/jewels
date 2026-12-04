"use client";

import Link from "next/link";
import { useState } from "react";
import Carousel from "@/components/Carousel";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import { img, inr } from "@/lib/format";

function Head({ s, href }) {
  return (
    <div className="section-head">
      <div>
        <h2>{s.title}</h2>
        {s.subtitle && <p>{s.subtitle}</p>}
      </div>
      {href && <Link href={href} className="view-all">View All ›</Link>}
    </div>
  );
}

function ProductsSection({ s }) {
  if (!s.products?.length) return null;
  return (
    <>
      <Head s={s} href={`/collections/${s.collectionSlug || "all"}${s.sort === "newest" ? "?sort=newest" : ""}`} />
      <Carousel label="products">
        {s.products.map((p) => <ProductCard key={p._id} product={p} />)}
      </Carousel>
    </>
  );
}

function TabsSection({ s }) {
  const [t, setT] = useState(0);
  if (!s.tabs?.length) return null;
  const tab = s.tabs[t];
  return (
    <>
      <Head s={s} href={`/collections/${tab.slug}`} />
      <div className="tabs" role="tablist">
        {s.tabs.map((x, i) => (
          <button key={x.slug} role="tab" aria-selected={i === t} className={`tab ${i === t ? "on" : ""}`} onClick={() => setT(i)}>
            {x.image && <img src={img(x.image, 100)} alt="" />}
            {x.title}
          </button>
        ))}
      </div>
      <Carousel label="products">
        {tab.products.map((p) => <ProductCard key={p._id} product={p} />)}
      </Carousel>
    </>
  );
}

function CollectionsSection({ s }) {
  if (!s.collections?.length) return null;
  return (
    <>
      <Head s={s} />
      <Carousel label="collections">
        {s.collections.map((c) => (
          <Link key={c._id} href={`/collections/${c.slug}`} className="occasion-card">
            <img src={img(c.image, 600)} alt="" loading="lazy" />
            <span>{c.title} ›</span>
          </Link>
        ))}
      </Carousel>
    </>
  );
}

export function OfferCards({ offers }) {
  const { notify } = useStore();
  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      notify(`Coupon ${code} copied`);
    } catch {
      notify(`Use code ${code} at checkout`);
    }
  };
  return (
    <div className="offer-grid">
      {offers.map((o) => (
        <div key={o._id} className="offer-card" style={{ background: o.color || "#fdf0c2" }}>
          <small>Enjoy</small>
          <h3>{o.title}</h3>
          <div className="small">{o.subtitle}</div>
          <button className="code" onClick={() => copy(o.code)} aria-label={`Copy coupon ${o.code}`}>
            {o.code} <span aria-hidden>⧉</span>
          </button>
          {o.minOrder > 0 && <div className="small muted mt-8">Min. order {inr(o.minOrder)}</div>}
        </div>
      ))}
    </div>
  );
}

export default function HomeSections({ sections, offers, banners, testimonials }) {
  const strips = banners.filter((b) => b.placement === "strip");
  return sections.map((s) => {
    let body = null;
    if (s.type === "products") body = <ProductsSection s={s} />;
    else if (s.type === "tabs") body = <TabsSection s={s} />;
    else if (s.type === "collections") body = <CollectionsSection s={s} />;
    else if (s.type === "offers" && offers.length) body = <><Head s={s} href="/offers" /><OfferCards offers={offers} /></>;
    else if (s.type === "banner-strip" && strips.length)
      body = (
        <div style={{ display: "grid", gap: 16 }}>
          {strips.map((b) => (
            <Link key={b._id} href={b.link || "/collections/all"} className="strip-banner"><img src={img(b.image, 1600)} alt={b.title || "Offer banner"} /></Link>
          ))}
        </div>
      );
    else if (s.type === "testimonials" && testimonials?.length)
      body = (
        <>
          <Head s={s} />
          <div className="testimonials">
            {testimonials.map((t, i) => (
              <div className="card" key={i}><div className="stars">{"★".repeat(t.rating)}</div><p>{t.text}</p><b>{t.name}</b></div>
            ))}
          </div>
        </>
      );
    if (!body) return null;
    return (
      <section key={s._id} className="section" style={s.background ? { background: s.background } : undefined}>
        <div className="container">{body}</div>
      </section>
    );
  });
}
