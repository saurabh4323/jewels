"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { img } from "@/lib/format";

export default function HeroSlider({ banners }) {
  const [i, setI] = useState(0);
  const n = banners.length;

  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 5000);
    return () => clearInterval(t);
  }, [n]);

  if (!n) return null;
  return (
    <div className="hero" aria-roledescription="carousel">
      <div className="hero-track">
        <div className="hero-slides" style={{ transform: `translateX(-${i * 100}%)` }}>
          {banners.map((b, idx) => (
            <Link key={b._id} href={b.link || "/collections/all"} className="hero-slide" aria-hidden={idx !== i} tabIndex={idx === i ? 0 : -1}>
              <img src={img(b.image, 1800)} alt={b.title || "Banner"} loading={idx === 0 ? "eager" : "lazy"} />
              {(b.title || b.subtitle) && (
                <div className="hero-text">
                  {b.title && <h2>{b.title}</h2>}
                  {b.subtitle && <p>{b.subtitle}</p>}
                  {b.ctaText && <span className="hero-cta">{b.ctaText} ›</span>}
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
      {n > 1 && (
        <>
          <button className="arrow l" onClick={() => setI((i - 1 + n) % n)} aria-label="Previous banner">‹</button>
          <button className="arrow r" onClick={() => setI((i + 1) % n)} aria-label="Next banner">›</button>
          <div className="dots">
            {banners.map((b, idx) => (
              <button key={b._id} className={idx === i ? "on" : ""} onClick={() => setI(idx)} aria-label={`Go to banner ${idx + 1}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
