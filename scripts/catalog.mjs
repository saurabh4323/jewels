// The store catalogue (seed/raw/catalog.json): products, categories, hero banners and home sections.
// Replaces ONLY those four; users, orders, carts, offers, pages and settings are left alone.
import fs from "node:fs";

const SECTIONS = [
  { type: "products", title: "Best Sellers", subtitle: "The pieces our customers love most", collectionSlug: "best-seller", sort: "featured", limit: 15 },
  { type: "collections", title: "Shop By Category", subtitle: "Bridal sets, bangles, earrings and more, chosen for every celebration." },
  { type: "tabs", title: "Everyday Favourites", subtitle: "Browse our jewellery by type", tabCollections: ["earrings", "rings", "bangles", "bracelets", "necklaces"], sort: "bestselling", limit: 10, background: "#f6f6ee" },
  { type: "products", title: "New Arrivals", subtitle: "Fresh additions to the store", collectionSlug: "new-arrivals", sort: "featured", limit: 10 },
  { type: "offers", title: "Save More with Offers" },
  { type: "products", title: "Bridal Jewellery", subtitle: "", collectionSlug: "bridal-jewellery", sort: "bestselling", limit: 10, background: "#fdf6f0" },
  { type: "products", title: "Sarees", subtitle: "", collectionSlug: "sarees", sort: "bestselling", limit: 10 },
  { type: "products", title: "Bangles", subtitle: "Bangle boxes and sets", collectionSlug: "bangles", sort: "featured", limit: 10, background: "#f6f6ee" },
  { type: "products", title: "Necklaces", subtitle: "", collectionSlug: "necklaces", sort: "featured", limit: 10 },
];

export async function replaceCatalog(M, file) {
  const { products, collections, banners } = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!products?.length || !collections?.length) throw new Error("catalog.json is empty; nothing was changed.");
  const now = Date.now();
  // List order is the shop's own order; descending createdAt keeps it in "featured" listings.
  const productDocs = products.map((p, i) => ({ ...p, createdAt: new Date(now - i * 60000) }));
  const slugs = new Set(collections.map((c) => c.slug));
  const sections = SECTIONS.filter((s) => !s.collectionSlug || slugs.has(s.collectionSlug)).map((s, order) => ({ ...s, order }));

  // Validate everything before deleting anything.
  const plan = [
    [M.Product, productDocs],
    [M.Collection, collections],
    [M.Banner, banners.map((b, order) => ({ ...b, order }))],
    [M.Section, sections],
  ];
  for (const [Model, docs] of plan) for (const d of docs) await new Model(d).validate();
  for (const [Model, docs] of plan) {
    await Model.deleteMany({});
    await Model.insertMany(docs);
  }
  return Object.fromEntries(plan.map(([Model, docs]) => [Model.modelName, docs.length]));
}
