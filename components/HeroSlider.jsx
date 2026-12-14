"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";
import { img } from "@/lib/format";

const DURATION = 6500; // ms each slide stays on screen; drives the progress bar too

// Slides stack on top of each other. The incoming slide wipes in over the outgoing one
// while its image settles from a slow zoom, and the active progress bar's CSS animation
// is the autoplay timer (onAnimationEnd advances), so pausing it pauses everything.
export default function HeroSlider({ banners }) {
  const [state, setState] = useState({ i: 0, prev: null, dir: 1 });
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const n = banners.length;
  if (!n) return null;

  const { i, prev, dir } = state;
  const goTo = (next, d) => setState((s) => (next === s.i ? s : { i: next, prev: s.i, dir: d }));
  const go = (d) => goTo((i + d + n) % n, d);
  const pad = (x) => String(x).padStart(2, "0");

  return (
    <section
      className={`hero ${paused ? "is-paused" : ""}`}
      aria-roledescription="carousel"
      aria-label="Featured offers"
      style={{ "--hero-dur": `${DURATION}ms` }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
      }}
    >
      <div className="hero-stage">
        {banners.map((b, idx) => {
          const cls = idx === i ? `on ${prev === null ? "first" : dir < 0 ? "from-l" : "from-r"}` : idx === prev ? "prev" : "";
          return (
            <Link
              key={b._id}
              href={b.link || "/collections/all"}
              className={`hero-slide ${cls}`}
              aria-hidden={idx !== i}
              tabIndex={idx === i ? 0 : -1}
            >
              <img src={img(b.image, 2400)} alt={b.title || "Banner"} loading={idx === 0 ? "eager" : "lazy"} fetchPriority={idx === 0 ? "high" : undefined} />
              {(b.title || b.subtitle) && (
                <div className="hero-text">
                  {b.subtitle && <small>{b.subtitle}</small>}
                  {b.title && <h2>{b.title}</h2>}
                  {b.ctaText && <span className="hero-cta">{b.ctaText}</span>}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      {n > 1 && (
        <>
          <button className="hero-arrow l" onClick={() => go(-1)} aria-label="Previous banner"><ChevronLeftIcon width={20} height={20} /></button>
          <button className="hero-arrow r" onClick={() => go(1)} aria-label="Next banner"><ChevronRightIcon width={20} height={20} /></button>
          <div className="hero-nav">
            <span className="hero-count" aria-live="polite">
              <b key={i}>{pad(i + 1)}</b><i />{pad(n)}
            </span>
            <div className="hero-bars">
              {banners.map((b, idx) => (
                <button
                  key={b._id}
                  className={idx === i ? "on" : idx < i ? "done" : ""}
                  onClick={() => goTo(idx, idx > i ? 1 : -1)}
                  aria-label={`Go to banner ${idx + 1}`}
                  aria-current={idx === i}
                >
                  <span key={idx === i ? `run-${i}-${prev}` : "idle"} onAnimationEnd={idx === i ? () => go(1) : undefined} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
