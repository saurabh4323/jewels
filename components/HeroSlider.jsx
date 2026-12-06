"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";
import { img } from "@/lib/format";

export default function HeroSlider({ banners }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const n = banners.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 5500);
    return () => clearInterval(t);
  }, [n, paused]);

  if (!n) return null;
  const go = (d) => setI((x) => (x + d + n) % n);

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="hero-slides" style={{ transform: `translateX(-${i * 100}%)` }}>
        {banners.map((b, idx) => (
          <Link key={b._id} href={b.link || "/collections/all"} className="hero-slide" aria-hidden={idx !== i} tabIndex={idx === i ? 0 : -1}>
            <img src={img(b.image, 2400)} alt={b.title || "Banner"} loading={idx === 0 ? "eager" : "lazy"} fetchPriority={idx === 0 ? "high" : undefined} />
            {(b.title || b.subtitle) && (
              <div className="hero-text">
                {b.subtitle && <small>{b.subtitle}</small>}
                {b.title && <h2>{b.title}</h2>}
                {b.ctaText && <span className="hero-cta">{b.ctaText}</span>}
              </div>
            )}
          </Link>
        ))}
      </div>
      {n > 1 && (
        <>
          <button className="hero-arrow l" onClick={() => go(-1)} aria-label="Previous banner"><ChevronLeftIcon width={22} height={22} /></button>
          <button className="hero-arrow r" onClick={() => go(1)} aria-label="Next banner"><ChevronRightIcon width={22} height={22} /></button>
          <div className="hero-dots">
            {banners.map((b, idx) => (
              <button key={b._id} className={idx === i ? "on" : ""} onClick={() => setI(idx)} aria-label={`Go to banner ${idx + 1}`} aria-current={idx === i} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
