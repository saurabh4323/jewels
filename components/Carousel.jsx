"use client";

import { useRef } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";

export default function Carousel({ children, label = "items" }) {
  const ref = useRef(null);
  const move = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  return (
    <div className="carousel">
      <button className="arrow l" onClick={() => move(-1)} aria-label={`Previous ${label}`}><ChevronLeftIcon width={20} height={20} /></button>
      <div className="carousel-track" ref={ref}>{children}</div>
      <button className="arrow r" onClick={() => move(1)} aria-label={`Next ${label}`}><ChevronRightIcon width={20} height={20} /></button>
    </div>
  );
}
