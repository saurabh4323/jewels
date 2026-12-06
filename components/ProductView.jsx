"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api, useStore } from "@/components/StoreProvider";
import { BagIcon, BoxIcon, ChevronLeftIcon, ChevronRightIcon, HeartIcon, PinIcon, SparkleIcon, TruckIcon } from "@/components/Icons";
import { discountPct, img, inr } from "@/lib/format";

function deliveryEstimate(pincode) {
  // Deterministic sandbox estimate: metro-like pincodes (starting 1-6) get faster delivery.
  const days = /^[1-6]/.test(pincode) ? 3 : 5;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(null);
  const list = images.length ? images : [""];
  const n = list.length;
  const go = (d) => setI((x) => (x + d + n) % n);
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <div className="gallery">
      {n > 1 && (
        <div className="thumbs">
          {list.map((src, idx) => (
            <button key={idx} className={idx === i ? "on" : ""} onClick={() => setI(idx)} aria-label={`Show image ${idx + 1}`}>
              <img src={img(src, 150)} alt="" />
            </button>
          ))}
        </div>
      )}
      <div className={`main-img ${zoom ? "zooming" : ""}`} onMouseMove={move} onMouseLeave={() => setZoom(null)}>
        <img key={i} src={img(list[i], 1200)} alt={title} style={zoom ? { transformOrigin: zoom } : undefined} />
        {n > 1 && (
          <>
            <button className="g-arrow l" onClick={() => go(-1)} aria-label="Previous image"><ChevronLeftIcon width={20} height={20} /></button>
            <button className="g-arrow r" onClick={() => go(1)} aria-label="Next image"><ChevronRightIcon width={20} height={20} /></button>
            <span className="g-count">{i + 1} / {n}</span>
          </>
        )}
      </div>
    </div>
  );
}

function Stars({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button type="button" key={n} className={n <= value ? "on" : ""} onClick={() => onChange(n)} role="radio" aria-checked={n === value} aria-label={`${n} star${n > 1 ? "s" : ""}`}>★</button>
      ))}
    </div>
  );
}

function Reviews({ product, reviews }) {
  const { user, notify } = useStore();
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const mine = user && reviews.some((r) => String(r.user) === String(user._id));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/reviews", { method: "POST", body: { productId: product._id, rating, text } });
      notify("Thanks for your review!");
      setRating(0);
      setText("");
      router.refresh();
    } catch (err) {
      notify(err.message, "err");
    } finally {
      setBusy(false);
    }
  };

  const shown = showAll ? reviews : reviews.slice(0, 4);
  return (
    <section className="reviews" id="reviews">
      <div className="row between wrap">
        <h2 style={{ fontSize: 22 }}>Customer Reviews</h2>
        {product.reviewCount > 0 && (
          <span className="row"><span className="rating" style={{ fontSize: 15 }}>★ {product.rating}</span><span className="muted">{product.reviewCount} reviews</span></span>
        )}
      </div>
      {reviews.length === 0 && <p className="muted">No reviews yet. Be the first to review this product.</p>}
      <div className="grid mt-16" style={{ gridTemplateColumns: "repeat(2, 1fr)" }}>
        {shown.map((r) => (
          <div key={r._id} className="review">
            <div className="row between"><b>{r.name}</b><span className="stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span></div>
            {r.text && <p style={{ margin: "8px 0 4px" }}>{r.text}</p>}
            <span className="small muted">{new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
        ))}
      </div>
      {reviews.length > 4 && (
        <button className="btn btn-outline btn-sm mt-16" onClick={() => setShowAll(!showAll)}>{showAll ? "Show fewer" : `Show all ${reviews.length} reviews`}</button>
      )}
      <div className="card mt-24">
        {!user ? (
          <p style={{ margin: 0 }}>
            <Link className="link" href={`/login?next=/product/${product.slug}`}>Log in</Link> to write a review.
          </p>
        ) : mine ? (
          <p style={{ margin: 0 }} className="muted">You have reviewed this product. Thank you!</p>
        ) : (
          <form onSubmit={submit}>
            <h3 style={{ fontSize: 17 }}>Write a review</h3>
            <Stars value={rating} onChange={setRating} />
            <textarea className="textarea mt-8" rows={3} maxLength={1000} placeholder="What did you like or dislike?" value={text} onChange={(e) => setText(e.target.value)} aria-label="Review text" />
            <button className="btn mt-8" disabled={busy || !rating}>{busy ? "Submitting..." : "Submit Review"}</button>
          </form>
        )}
      </div>
    </section>
  );
}

export default function ProductView({ product, reviews, collections, freeShippingAbove = 0 }) {
  const { addToCart, wishlist, toggleWishlist, pincode, setPincode } = useStore();
  const firstAvailable = product.variants.find((v) => v.available) || product.variants[0];
  const [variant, setVariant] = useState(firstAvailable?.title);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [personalization, setPersonalization] = useState("");
  const [pin, setPin] = useState(pincode);
  const [pinMsg, setPinMsg] = useState(pincode ? `Delivery by ${deliveryEstimate(pincode)}` : "");
  const [busy, setBusy] = useState(false);

  const v = useMemo(() => product.variants.find((x) => x.title === variant) || firstAvailable, [variant, product.variants, firstAvailable]);
  const pct = discountPct(v.price, v.compareAtPrice);
  const liked = wishlist.includes(String(product._id));
  const hasOptions = product.variants.length > 1;
  const crumb = collections[0];

  const checkPin = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pin)) return setPinMsg("Please enter a valid 6-digit pincode.");
    setPincode(pin);
    setPinMsg(`Delivery by ${deliveryEstimate(pin)}`);
  };

  const add = async (buyNow) => {
    if (product.personalizable && !personalization.trim()) {
      document.getElementById("personalize")?.focus();
      return addToCart({ productId: product._id, variant: v.title, qty, message, personalization, requirePersonalization: true });
    }
    setBusy(true);
    await addToCart({ productId: product._id, variant: v.title, qty, message, personalization }, { buyNow });
    setBusy(false);
  };

  return (
    <>
      <div className="breadcrumb">
        <Link href="/">Home</Link> / {crumb ? <><Link href={`/collections/${crumb.slug}`}>{crumb.title}</Link> / </> : null}{product.title}
      </div>
      <div className="pdp">
        <Gallery images={product.images} title={product.title} />
        <div className="pdp-info">
          {crumb && <Link href={`/collections/${crumb.slug}`} className="eyebrow pdp-eyebrow">{crumb.title}</Link>}
          <div className="pdp-title">
            <h1>{product.title}</h1>
            <button className={`heart ${liked ? "on" : ""}`} onClick={() => toggleWishlist(String(product._id))} aria-label={liked ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={liked}>
              <HeartIcon width={19} height={19} />
            </button>
          </div>
          {product.reviewCount > 0 && (
            <a href="#reviews" className="pdp-rating">
              <span className="stars-row" style={{ "--r": product.rating }} aria-hidden="true" />
              <span>{product.rating} · {product.reviewCount} review{product.reviewCount > 1 ? "s" : ""}</span>
            </a>
          )}
          <div className="pdp-price-row">
            <span className="pdp-price">{inr(v.price)}</span>
            {pct > 0 && <><span className="mrp">{inr(v.compareAtPrice)}</span><span className="save">Save {pct}%</span></>}
          </div>
          <div className="small muted">Inclusive of all taxes · {v.price >= freeShippingAbove ? "Free delivery" : `Free delivery above ${inr(freeShippingAbove)}`}</div>

          {hasOptions && (
            <div className="box">
              <h3>{product.optionName || "Options"}: <span className="muted">{v.title}</span></h3>
              <div className="variants" role="radiogroup" aria-label={product.optionName || "Options"}>
                {product.variants.map((x) => (
                  <button key={x.title} className={`variant ${x.title === v.title ? "on" : ""}`} disabled={!x.available} onClick={() => setVariant(x.title)} role="radio" aria-checked={x.title === v.title}>
                    {x.title}
                    <small>{inr(x.price)}{!x.available ? " · Sold out" : ""}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.personalizable && (
            <div className="box">
              <h3>Personalisation</h3>
              <input id="personalize" className="input" maxLength={200} placeholder="Name / date / text to engrave or print" value={personalization} onChange={(e) => setPersonalization(e.target.value)} />
              <div className="help">Required. Personalised items are dispatched in 1–3 working days.</div>
            </div>
          )}

          <div className="box">
            <h3>Gift message <span className="muted">(optional)</span></h3>
            <textarea className="textarea" rows={2} maxLength={300} placeholder="Write a message for the card" value={message} onChange={(e) => setMessage(e.target.value)} aria-label="Gift message" />
          </div>

          {v.available ? (
            <div className="buy-row">
              <div className="qty">
                <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
                <span aria-live="polite">{qty}</span>
                <button onClick={() => setQty(Math.min(20, qty + 1))} aria-label="Increase quantity">+</button>
              </div>
              <button className="btn btn-outline" disabled={busy} onClick={() => add(false)}><BagIcon width={18} height={18} />Add to cart</button>
              <button className="btn" disabled={busy} onClick={() => add(true)}>Buy now</button>
            </div>
          ) : (
            <button className="btn btn-block mt-16" disabled>Out of stock</button>
          )}

          <div className="pdp-perks">
            <div><TruckIcon width={22} height={22} /><span>Dispatch in<br />24 hours</span></div>
            <div><BoxIcon width={22} height={22} /><span>Gift-ready<br />packaging</span></div>
            <div><SparkleIcon width={22} height={22} /><span>{product.personalizable ? <>Personalised<br />for you</> : <>Handpicked<br />quality</>}</span></div>
          </div>

          <div className="box">
            <h3>Check delivery date</h3>
            <form className="pin" onSubmit={checkPin}>
              <span className="row" style={{ paddingLeft: 12, gap: 6 }}><PinIcon width={18} /> IN</span>
              <input inputMode="numeric" maxLength={6} placeholder="Enter pincode" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, "")); setPinMsg(""); }} aria-label="Delivery pincode" />
              <button>Check</button>
            </form>
            {pinMsg && <p className="small" style={{ color: pinMsg.startsWith("Delivery") ? "var(--success)" : "var(--danger)" }}>{pinMsg}</p>}
          </div>

          <div className="accs">
            <details className="acc" open>
              <summary>Description</summary>
              <div>{product.description || "No description yet."}</div>
            </details>
            <details className="acc">
              <summary>Care instructions</summary>
              <div>{"Keep away from water, perfume and moisture.\nStore in the pouch provided to avoid scratches.\nProduct colour may vary slightly due to lighting."}</div>
            </details>
            <details className="acc">
              <summary>Delivery &amp; payment</summary>
              <div>{"Dispatched within 24 hours (personalised items in 1–3 working days).\nYou can track your order from My Orders.\nOnline payments are currently disabled, so orders are placed without payment."}</div>
            </details>
          </div>
        </div>
      </div>
      <Reviews product={product} reviews={reviews} />
    </>
  );
}
