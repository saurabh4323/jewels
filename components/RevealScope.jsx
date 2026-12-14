"use client";

import { useEffect, useRef } from "react";

// Wraps a page region and fades/lifts every [data-reveal] element inside it the first time
// it scrolls into view. Content stays visible without JS: hiding only starts once the
// scope has mounted (the "reveal-ready" class), and reduced-motion users skip it entirely.
export default function RevealScope({ children, className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (typeof IntersectionObserver === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        // Also reveal anything already above the viewport (jump links, restored scroll).
        if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add("in"); io.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -60px 0px", threshold: 0.08 }
    );
    const watch = () => root.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => io.observe(el));
    watch();
    root.classList.add("reveal-ready");

    // Sections that swap content (tabs) can add new elements later.
    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });

    // A fast jump past an element never fires an intersection, so catch those on scroll.
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.querySelectorAll("[data-reveal]:not(.in)").forEach((el) => {
          if (el.getBoundingClientRect().bottom < 0) { el.classList.add("in"); io.unobserve(el); }
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); mo.disconnect(); window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return <div ref={ref} className={className}>{children}</div>;
}
