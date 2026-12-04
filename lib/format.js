export function inr(value) {
  const n = Number(value) || 0;
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

export function discountPct(price, compareAt) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

// Shopify CDN supports on-the-fly resizing through the width param.
export function img(src, width = 600) {
  if (!src) return "/placeholder.svg";
  if (src.includes("cdn.shopify.com") || src.includes("/cdn/shop/")) return `${src}${src.includes("?") ? "&" : "?"}width=${width}`;
  return src;
}

export function minPrice(product) {
  const vs = product?.variants || [];
  if (!vs.length) return { price: 0, compareAtPrice: null };
  return vs.reduce((best, v) => (v.price < best.price ? v : best), vs[0]);
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export const ORDER_STATUSES = ["placed", "confirmed", "packed", "shipped", "delivered", "cancelled"];
