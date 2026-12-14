"use client";

import { useEffect, useState } from "react";

// One quote at a time, cross-fading on a slow timer; pauses while hovered or focused.
export default function Testimonials({ items }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = items.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 6500);
    return () => clearTimeout(t);
  }, [i, n, paused]);

  return (
    <div
      className="tquotes"
      data-reveal
      aria-roledescription="carousel"
      aria-label="Customer reviews"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="tq-mark" aria-hidden="true">“</span>
      <div className="tq-stage">
        {items.map((t, idx) => (
          <figure key={idx} className={`tq ${idx === i ? "on" : ""}`} aria-hidden={idx !== i}>
            <div className="stars" aria-label={`${t.rating} out of 5`}>{"★".repeat(t.rating)}</div>
            <blockquote>{t.text}</blockquote>
            <figcaption>{t.name}</figcaption>
          </figure>
        ))}
      </div>
      {n > 1 && (
        <div className="tq-dots">
          {items.map((t, idx) => (
            <button key={idx} className={idx === i ? "on" : ""} onClick={() => setI(idx)} aria-label={`Show review ${idx + 1}`} aria-current={idx === i} />
          ))}
        </div>
      )}
    </div>
  );
}
