"use client";

import { useRef } from "react";

export default function Carousel({ children, label = "items" }) {
  const ref = useRef(null);
  const move = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="carousel">
      <button className="arrow l" onClick={() => move(-1)} aria-label={`Previous ${label}`}>‹</button>
      <div className="carousel-track" ref={ref}>{children}</div>
      <button className="arrow r" onClick={() => move(1)} aria-label={`Next ${label}`}>›</button>
    </div>
  );
}
