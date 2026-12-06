"use client";

import Link from "next/link";
import { useState } from "react";
import Carousel from "@/components/Carousel";
import ProductCard from "@/components/ProductCard";
import { useStore } from "@/components/StoreProvider";
import { ArrowIcon, CopyIcon } from "@/components/Icons";
import { img, inr } from "@/lib/format";

const EYEBROW = {
  products: "Shop the edit",
  tabs: "Most loved",
  collections: "Find your favourites",
  offers: "Exclusive savings",
  testimonials: "Kind words",
};

function Head({ s, eyebrow }) {
  return (
    <div className="section-head">
      <small className="eyebrow">{eyebrow ?? EYEBROW[s.type]}</small>
      <h2>{s.title}</h2>
      <span className="ornament" aria-hidden="true"><i /></span>
      {s.subtitle && <p>{s.subtitle}</p>}
    </div>
  );
}

function ViewAll({ href, children = "View all" }) {
  return (
    <div className="view-all-row">
      <Link href={href} className="text-link">{children}</Link>
    </div>
  );
}

function Spotlight({ s, href }) {
  return (
    <div className={`spotlight ${s.flip ? "flip" : ""}`}>
      <Link href={href} className="spot-cover">
        <img src={img(s.cover, 900)} alt="" loading="lazy" />
        <span className="spot-text">
          <small className="eyebrow">{s.sort === "newest" ? "Just in" : "The collection"}</small>
          <b>{s.title}</b>
          {s.subtitle && <em>{s.subtitle}</em>}
          <span className="spot-cta">Shop now <ArrowIcon width={16} height={16} /></span>
        </span>
      </Link>
      <div className="spot-products">
        <Carousel label="products">
          {s.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </Carousel>
      </div>
    </div>
  );
}

function ProductsSection({ s }) {
  if (!s.products?.length) return null;
  const href = `/collections/${s.collectionSlug || "all"}${s.sort === "newest" ? "?sort=newest" : ""}`;
  if (s.spotlight && s.cover) return <Spotlight s={s} href={href} />;
  return (
    <>
      <Head s={s} eyebrow={s.sort === "newest" ? "Just in" : undefined} />
      <Carousel label="products">
        {s.products.map((p) => <ProductCard key={p._id} product={p} />)}
      </Carousel>
      <ViewAll href={href}>Shop {s.title}</ViewAll>
    </>
  );
}

function TabsSection({ s }) {
  const [t, setT] = useState(0);
  if (!s.tabs?.length) return null;
  const tab = s.tabs[t];
  return (
    <>
      <Head s={s} />
      <div className="tabs" role="tablist">
        {s.tabs.map((x, i) => (
          <button key={x.slug} role="tab" aria-selected={i === t} className={`tab ${i === t ? "on" : ""}`} onClick={() => setT(i)}>
            {x.title}
          </button>
        ))}
      </div>
      <Carousel label="products">
        {tab.products.map((p) => <ProductCard key={p._id} product={p} />)}
      </Carousel>
      <ViewAll href={`/collections/${tab.slug}`}>Shop all {tab.title}</ViewAll>
    </>
  );
}

function CollectionsSection({ s }) {
  if (!s.collections?.length) return null;
  const tiles = s.collections.slice(0, 6);
  return (
    <div className="cat-split">
      <div className="cat-intro">
        <small className="eyebrow">{EYEBROW.collections}</small>
        <h2>{s.title}</h2>
        <p>{s.subtitle || "Jewellery, keepsakes and hampers, chosen for every celebration."}</p>
        <Link href="/collections/all" className="btn-line">All categories</Link>
      </div>
      <div className="cat-grid">
        {tiles.map((c) => (
          <Link key={c._id} href={`/collections/${c.slug}`} className="cat-tile">
            <span className="cat-img"><img src={img(c.image, 500)} alt="" loading="lazy" /></span>
            <span className="cat-name">{c.title}</span>
          </Link>
        ))}
      </div>
    </div>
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
        <div key={o._id} className="offer-card" style={o.color ? { "--offer": o.color } : undefined}>
          <small className="eyebrow">Enjoy</small>
          <h3>{o.title}</h3>
          <p>{o.subtitle}</p>
          <button className="code" onClick={() => copy(o.code)} aria-label={`Copy coupon ${o.code}`}>
            <span>{o.code}</span><CopyIcon width={15} height={15} />
          </button>
          {o.minOrder > 0 && <div className="offer-min">Min. order {inr(o.minOrder)}</div>}
        </div>
      ))}
    </div>
  );
}

export default function HomeSections({ sections, offers, banners, testimonials }) {
  const strips = banners.filter((b) => b.placement === "strip");
  // Every other product section uses the spotlight layout, so the page doesn't repeat one carousel style.
  let productIndex = 0;
  return sections.map((s) => {
    let body = null;
    if (s.type === "products" && s.products?.length) { const k = productIndex++; body = <ProductsSection s={{ ...s, spotlight: k % 2 === 1, flip: k % 4 === 3 }} />; }
    else if (s.type === "tabs") body = <TabsSection s={s} />;
    else if (s.type === "collections") body = <CollectionsSection s={s} />;
    else if (s.type === "offers" && offers.length) body = <><Head s={s} /><OfferCards offers={offers} /><ViewAll href="/offers">See all offers</ViewAll></>;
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
              <figure className="quote" key={i}>
                <div className="stars" aria-label={`${t.rating} out of 5`}>{"★".repeat(t.rating)}</div>
                <blockquote>“{t.text}”</blockquote>
                <figcaption>{t.name}</figcaption>
              </figure>
            ))}
          </div>
        </>
      );
    if (!body) return null;
    return (
      <section key={s._id} className={`section section-${s.type}${s.type === "products" && body?.props?.s?.spotlight ? " is-spot" : ""}`} style={s.background ? { background: s.background } : undefined}>
        <div className="container">{body}</div>
      </section>
    );
  });
}
