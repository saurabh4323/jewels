"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/Icons";

// Horizontal product rail: snap scrolling, mouse drag on desktop, arrows that fade out
// at either end, and a thin progress line showing how far along the rail you are.
export default function Carousel({ children, label = "items" }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const [pos, setPos] = useState({ start: true, end: false, p: 0, w: 1 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setPos({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft >= max - 4,
        p: max > 0 ? el.scrollLeft / max : 0,
        w: el.scrollWidth ? Math.min(1, el.clientWidth / el.scrollWidth) : 1,
      });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", update); ro.disconnect(); };
  }, [children]);

  const move = (dir) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  // Mouse-only drag; touch keeps native momentum scrolling.
  const onPointerDown = (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true;
      ref.current.classList.add("dragging");
      ref.current.setPointerCapture(e.pointerId);
    }
    if (d.moved) ref.current.scrollLeft = d.left - dx;
  };
  const endDrag = (e) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    ref.current.classList.remove("dragging");
    if (ref.current.hasPointerCapture?.(e.pointerId)) ref.current.releasePointerCapture(e.pointerId);
    // Swallow the click that follows a drag so it doesn't open a product.
    const stop = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
    ref.current.addEventListener("click", stop, { capture: true, once: true });
    setTimeout(() => ref.current?.removeEventListener("click", stop, { capture: true }), 0);
  };

  const scrollable = pos.w < 0.999;

  return (
    <div className={`carousel ${scrollable ? "is-scrollable" : ""}`}>
      <button className="arrow l" onClick={() => move(-1)} aria-label={`Previous ${label}`} disabled={pos.start} tabIndex={pos.start ? -1 : 0}>
        <ChevronLeftIcon width={20} height={20} />
      </button>
      <div
        className="carousel-track"
        ref={ref}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(e) => e.preventDefault()}
      >
        {children}
      </div>
      <button className="arrow r" onClick={() => move(1)} aria-label={`Next ${label}`} disabled={pos.end} tabIndex={pos.end ? -1 : 0}>
        <ChevronRightIcon width={20} height={20} />
      </button>
      {scrollable && (
        <div className="carousel-progress" aria-hidden="true">
          <span style={{ width: `${pos.w * 100}%`, transform: `translateX(${(pos.p * (1 - pos.w) / pos.w) * 100}%)` }} />
        </div>
      )}
    </div>
  );
}
