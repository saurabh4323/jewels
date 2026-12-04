import * as M from "@/lib/models";
import { RESOURCES } from "@/lib/adminConfig";
import { slugify } from "@/lib/format";

export const MODELS = {
  products: M.Product,
  collections: M.Collection,
  banners: M.Banner,
  offers: M.Offer,
  sections: M.Section,
  pages: M.Page,
  orders: M.Order,
  users: M.User,
  reviews: M.Review,
  contacts: M.Contact,
  subscribers: M.Subscriber,
};

const str = (v, max = 5000) => (v == null ? "" : String(v).trim().slice(0, max));
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const strList = (v) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((x) => String(x).trim())
    .filter(Boolean)
    .slice(0, 200);

// Coerce one field value according to its admin type.
export function coerce(field, value) {
  switch (field.type) {
    case "number":
      return num(value);
    case "bool":
      return value === true || value === "true" || value === "on";
    case "select":
      return field.options.includes(value) ? value : field.options[0];
    case "images":
    case "list":
    case "tags":
    case "collections":
      return strList(value);
    case "date":
      return value ? new Date(value) : null;
    case "variants":
      return (Array.isArray(value) ? value : [])
        .map((v) => ({
          title: str(v.title, 120) || "Default",
          price: Math.max(0, num(v.price)),
          compareAtPrice: v.compareAtPrice === "" || v.compareAtPrice == null ? null : Math.max(0, num(v.compareAtPrice)) || null,
          available: v.available !== false && v.available !== "false",
        }))
        .slice(0, 100);
    case "testimonials":
      return (Array.isArray(value) ? value : [])
        .map((t) => ({ name: str(t.name, 80), text: str(t.text, 500), rating: Math.min(5, Math.max(1, num(t.rating) || 5)) }))
        .filter((t) => t.name && t.text);
    case "textarea":
      return str(value, 20000);
    default:
      return str(value, 1000);
  }
}

// Build a sanitized update object from request data using the resource's field whitelist.
export function sanitize(resource, data, { partial = false } = {}) {
  const cfg = RESOURCES[resource];
  const out = {};
  const errors = [];
  for (const field of cfg.fields) {
    if (!(field.name in data)) {
      if (!partial && field.default !== undefined) out[field.name] = field.default;
      continue;
    }
    out[field.name] = coerce(field, data[field.name]);
    if (field.required && (out[field.name] === "" || out[field.name] == null)) errors.push(`${field.name} is required.`);
  }
  if ("slug" in out || (!partial && cfg.fields.some((f) => f.name === "slug"))) {
    out.slug = slugify(out.slug || data.title || "");
    if (!out.slug && cfg.fields.some((f) => f.name === "slug")) errors.push("slug or title is required.");
  }
  if (resource === "offers" && out.code) out.code = out.code.toUpperCase().replace(/\s+/g, "");
  if (resource === "products" && "variants" in out && !out.variants.length) errors.push("Add at least one variant with a price.");
  return { data: out, error: errors[0] || null };
}
