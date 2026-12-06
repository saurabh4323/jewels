import { connectDB, plain } from "@/lib/db";
import { Banner, Collection, Offer, Page, Product, Review, Section, Settings } from "@/lib/models";
import { escapeRegex } from "@/lib/auth";

export async function getSettings() {
  await connectDB();
  const s = await Settings.findOne({ key: "site" }).lean();
  return plain(s || { siteName: "House of Jewels", announcements: [] });
}

export async function getMenu() {
  await connectDB();
  return plain(await Collection.find({ showInMenu: true }).sort({ order: 1, title: 1 }).lean());
}

export async function getLayoutData() {
  await connectDB();
  const [settings, menu, pages] = await Promise.all([
    getSettings(),
    getMenu(),
    Page.find({ active: true }).select("slug title footerGroup").sort({ title: 1 }).lean(),
  ]);
  return { settings, menu, pages: plain(pages) };
}

const SORTS = {
  featured: { sold: -1, createdAt: -1 },
  bestselling: { sold: -1 },
  newest: { createdAt: -1 },
  "price-asc": { minPrice: 1 },
  "price-desc": { minPrice: -1 },
  rating: { rating: -1, reviewCount: -1 },
};

// Shared product query used by listing pages, search and home sections.
export async function queryProducts({
  collection,
  q,
  min,
  max,
  sort = "featured",
  inStock,
  page = 1,
  limit = 24,
} = {}) {
  await connectDB();
  const match = { active: true };
  if (collection && collection !== "all") match.collections = collection;
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    match.$or = [{ title: rx }, { description: rx }, { tags: rx }, { collections: rx }];
  }
  const pipeline = [
    { $match: match },
    { $addFields: { minPrice: { $min: "$variants.price" }, anyAvailable: { $anyElementTrue: ["$variants.available"] } } },
  ];
  const priceMatch = {};
  if (min) priceMatch.$gte = Number(min);
  if (max) priceMatch.$lte = Number(max);
  if (Object.keys(priceMatch).length) pipeline.push({ $match: { minPrice: priceMatch } });
  if (inStock) pipeline.push({ $match: { anyAvailable: true } });

  const countPipeline = [...pipeline, { $count: "n" }];
  pipeline.push({ $sort: { ...(SORTS[sort] || SORTS.featured), _id: 1 } });
  pipeline.push({ $skip: (Math.max(1, page) - 1) * limit }, { $limit: limit });

  const [items, count] = await Promise.all([
    Product.aggregate(pipeline),
    Product.aggregate(countPipeline),
  ]);
  return { items: plain(items), total: count[0]?.n || 0, page, pages: Math.max(1, Math.ceil((count[0]?.n || 0) / limit)) };
}

export async function getPriceBounds(collection) {
  await connectDB();
  const match = { active: true };
  if (collection && collection !== "all") match.collections = collection;
  const r = await Product.aggregate([
    { $match: match },
    { $project: { p: { $min: "$variants.price" } } },
    { $group: { _id: null, min: { $min: "$p" }, max: { $max: "$p" } } },
  ]);
  return { min: Math.floor(r[0]?.min || 0), max: Math.ceil(r[0]?.max || 0) };
}

export async function getCollection(slug) {
  await connectDB();
  if (slug === "all") return { slug: "all", title: "All Products", description: "Browse our full range of jewellery and gifts." };
  return plain(await Collection.findOne({ slug }).lean());
}

export async function getProduct(slug) {
  await connectDB();
  const p = await Product.findOne({ slug, active: true }).lean();
  if (!p) return null;
  const [reviews, related, cols] = await Promise.all([
    Review.find({ product: p._id, approved: true }).sort({ createdAt: -1 }).limit(50).lean(),
    Product.find({ active: true, _id: { $ne: p._id }, collections: { $in: p.collections.filter((c) => c !== "all-products") } })
      .sort({ sold: -1 })
      .limit(10)
      .lean(),
    Collection.find({ slug: { $in: p.collections } }).select("slug title").lean(),
  ]);
  return plain({ product: p, reviews, related, collections: cols });
}

export async function getHomeData() {
  await connectDB();
  const [banners, sections, offers, iconCollections, settings] = await Promise.all([
    Banner.find({ active: true }).sort({ order: 1 }).lean(),
    Section.find({ active: true }).sort({ order: 1 }).lean(),
    Offer.find({ active: true, showOnHome: true }).sort({ createdAt: 1 }).lean(),
    Collection.find({ showInIconRow: true }).sort({ order: 1 }).lean(),
    getSettings(),
  ]);

  const filled = [];
  for (const s of sections) {
    const section = { ...s };
    if (s.type === "products") {
      section.products = (await queryProducts({ collection: s.collectionSlug, sort: s.sort, limit: s.limit })).items;
      const col = s.collectionSlug && s.collectionSlug !== "all" ? await Collection.findOne({ slug: s.collectionSlug }).select("title image").lean() : null;
      section.cover = col?.image || section.products[0]?.images?.[0] || "";
    } else if (s.type === "tabs") {
      section.tabs = [];
      for (const slug of s.tabCollections) {
        const col = await Collection.findOne({ slug }).lean();
        if (!col) continue;
        const prods = (await queryProducts({ collection: slug, sort: s.sort, limit: s.limit })).items;
        section.tabs.push({ slug, title: col.title, image: col.image, products: prods });
      }
    } else if (s.type === "collections") {
      section.collections = iconCollections;
    }
    filled.push(section);
  }
  return plain({ banners, sections: filled, offers, iconCollections, settings });
}

export async function getPage(slug) {
  await connectDB();
  return plain(await Page.findOne({ slug, active: true }).lean());
}
