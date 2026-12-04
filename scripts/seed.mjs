// Resets the database to a known state (wipes and reloads everything):
//   npm run seed
// Against a cloud DB, set MONGODB_URI / ADMIN_EMAIL / ADMIN_PASSWORD as env vars first.
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as M from "../lib/models.js";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");

// Minimal .env.local loader (no extra dependency). Real environment variables take priority.
const envFile = path.join(root, ".env.local");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
for (const key of ["MONGODB_URI", "ADMIN_EMAIL", "ADMIN_PASSWORD"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Set it in .env.local or as an environment variable.`);
    process.exit(1);
  }
}

const raw = (f) => JSON.parse(fs.readFileSync(path.join(root, "seed", "raw", f), "utf8"));

const stripEmoji = (s) =>
  String(s || "")
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}‍️]/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const slugify = (t) =>
  stripEmoji(t)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

// Deterministic pseudo-random numbers so every reset produces the same data.
function hash(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return Math.abs(h);
}

// Source collection handle -> our slug, title, menu order. Collections not listed are dropped.
const COLLECTION_MAP = {
  "top-trends-best-selling-collection": ["viral-collection", "Our Viral Collection", 1],
  "earrings-🌸": ["earrings", "Earrings", 2],
  "rings-💍": ["rings", "Rings", 3],
  bangles: ["bangles", "Bangles", 4],
  "bracelets-🏻": ["bracelets", "Bracelets", 5],
  "necklace-🏻": ["necklaces", "Necklaces", 6],
  "hamper-for-her": ["gifts-for-her", "Gifts For Her", 7],
  "hamper-for-him": ["gifts-for-him", "Gifts For Him", 8],
  "anniversary-hamper🌷": ["anniversary-hampers", "Anniversary Hampers", 9],
  "birthday-hampers🎂": ["birthday-hampers", "Birthday Hampers", 10],
  "keychains-🚗": ["keychains", "Keychains", 11],
};

const COLLECTION_BLURB = {
  "viral-collection": "The pieces everyone is talking about right now.",
  earrings: "Studs, jhumkas, hoops and statement drops for every outfit.",
  rings: "Everyday bands, adjustable rings and personalised keepsakes.",
  bangles: "Stackable bangles and kadas in classic and modern finishes.",
  bracelets: "Charm, chain and name bracelets made for gifting.",
  necklaces: "Pendants and necklaces, from minimal to personalised.",
  "gifts-for-her": "Thoughtful jewellery and hampers she will love.",
  "gifts-for-him": "Watches, bracelets, keychains and hampers for him.",
  "anniversary-hampers": "Curated hampers to celebrate your years together.",
  "birthday-hampers": "Ready-to-gift birthday hampers with a personal touch.",
  keychains: "Personalised keychains for cars, bikes and keys.",
};

// Short, original product copy built from the product's own attributes.
function describe(title, cols, optionName, variants) {
  const name = stripEmoji(title);
  const colTitles = cols.map((c) => (c === "trending-gifts" ? "Trending Gifts" : Object.values(COLLECTION_MAP).find((x) => x[0] === c)?.[1])).filter(Boolean);
  const personal = /custom|personal|name|engrav|photo/i.test(name);
  const lines = [
    `${name} from House of Jewels${colTitles.length ? `, part of our ${colTitles.slice(0, 2).join(" and ")} range` : ""}.`,
    personal
      ? "This piece can be personalised. Add the name, date or text you want in the personalisation box before adding it to your cart."
      : "Finished by hand and packed in a gift-ready box, so it is ready to give the moment it arrives.",
  ];
  if (optionName && variants.length > 1) {
    lines.push(`Available in ${variants.length} ${optionName.toLowerCase()} options: ${variants.slice(0, 6).map((v) => v.title).join(", ")}${variants.length > 6 ? " and more" : ""}.`);
  }
  lines.push("Care: keep away from water, perfume and moisture, and store in the pouch provided.");
  return lines.join("\n\n");
}

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected. Resetting collections...");
  for (const m of Object.values(M)) await m.deleteMany({});

  // Collections
  const srcCols = raw("collections.json");
  const cols = [];
  for (const c of srcCols) {
    const map = COLLECTION_MAP[c.h];
    if (!map) continue;
    cols.push({
      slug: map[0],
      title: map[1],
      description: COLLECTION_BLURB[map[0]] || "",
      image: c.img || "",
      order: map[2],
      showInMenu: true,
      showInIconRow: true,
    });
  }
  await M.Collection.insertMany(cols);

  // Products
  const srcProducts = raw("products.json");
  const seen = new Set();
  const products = [];
  srcProducts.forEach((p, idx) => {
    let slug = slugify(p.h) || slugify(p.t) || `product-${idx}`;
    while (seen.has(slug)) slug += "-2";
    seen.add(slug);
    const collections = [...new Set(p.c.map((h) => COLLECTION_MAP[h]?.[0]).filter(Boolean))];
    const optionName = p.o[0] && p.o[0] !== "Title" ? p.o.join(" / ") : "";
    const variants = p.v.map(([title, price, compareAtPrice, available]) => ({
      title: title === "Default Title" ? "Default" : title,
      price,
      compareAtPrice: compareAtPrice && compareAtPrice > price ? compareAtPrice : null,
      available: !!available,
    }));
    const h = hash(slug);
    const title = stripEmoji(p.t);
    products.push({
      slug,
      title,
      description: describe(p.t, collections, optionName, variants),
      images: p.i,
      optionName,
      variants,
      collections,
      tags: [...new Set([...(p.tg || []), ...collections])],
      badge: idx < 12 ? "Bestseller" : h % 9 === 0 ? "New" : "",
      sold: Math.max(0, 500 - idx * 3) + (h % 40), // source list order is the shop's best-selling order
      stock: 20 + (h % 180),
      personalizable: /custom|personal|name|engrav|photo/i.test(title),
      active: true,
      createdAt: new Date(Date.now() - (h % 120) * 86400000),
    });
  });
  await M.Product.insertMany(products);

  // Trending Gifts: jewellery & personalised gifts from FNP and IGP (see scripts/build_extra.py).
  const extra = raw("extra.json");
  await M.Collection.create({
    slug: "trending-gifts",
    title: "Trending Gifts",
    description: "Personalised jewellery, pendants and gift hampers everyone is gifting right now.",
    image: extra.products[0]?.images[0] || "",
    order: 0,
    showInMenu: true,
    showInIconRow: true,
  });
  const guessCollections = (t) => {
    const c = new Set(["trending-gifts"]);
    if (/necklace|pendant|locket/i.test(t)) c.add("necklaces");
    if (/bracelet|kada/i.test(t)) c.add("bracelets");
    if (/earring|dangler|stud/i.test(t)) c.add("earrings");
    if (/birthday/i.test(t)) c.add("birthday-hampers");
    if (/anniversary|romantic|together|love/i.test(t)) c.add("anniversary-hampers");
    if (/for men|kada|hanuman|onkar/i.test(t)) c.add("gifts-for-him");
    if (!/for men/i.test(t)) c.add("gifts-for-her");
    return [...c];
  };
  const extraDocs = extra.products.map((p, idx) => {
    let slug = slugify(p.slug);
    while (seen.has(slug)) slug += "-2";
    seen.add(slug);
    const collections = guessCollections(p.title);
    const variants = [{ title: "Default", price: p.price, compareAtPrice: p.mrp && p.mrp > p.price ? p.mrp : null, available: true }];
    const h = hash(slug);
    return {
      slug,
      title: p.title,
      description: describe(p.title, collections, "", variants),
      images: p.images,
      optionName: "",
      variants,
      collections,
      tags: [...collections, p.src],
      badge: idx % 4 === 0 ? "Trending" : "",
      sold: 300 + (h % 200),
      stock: 30 + (h % 150),
      personalizable: !!p.personal,
      active: true,
      createdAt: new Date(Date.now() - (h % 20) * 86400000),
    };
  });
  // Interleave FNP and IGP items so the section mixes both sources.
  const fnpDocs = extraDocs.filter((d) => d.tags.includes("fnp"));
  const igpDocs = extraDocs.filter((d) => d.tags.includes("igp"));
  const mixed = [];
  for (let i = 0; i < Math.max(fnpDocs.length, igpDocs.length); i++) {
    if (igpDocs[i]) mixed.push(igpDocs[i]);
    if (fnpDocs[i]) mixed.push(fnpDocs[i]);
  }
  mixed.forEach((d, i) => (d.sold = 200 - i)); // keeps the mixed order in Trending Gifts without outranking real bestsellers
  await M.Product.insertMany(mixed);
  products.push(...mixed);

  // Hero banners: FNP + IGP slides are live; the shop's original slides are kept (turned off) in admin.
  const heroBanners = extra.banners.filter((b) => b.ok);
  const banners = raw("shop_banners.json");
  await M.Banner.insertMany([
    ...heroBanners.map((b, i) => ({ title: "", subtitle: "", image: b.image, link: b.link, ctaText: "Shop Now", placement: "hero", order: i, active: true })),
    ...banners.map((b, i) => ({
      title: "",
      subtitle: "",
      image: b.s.replace(/^https?:\/\/(www\.)?customerfriendlyshop\.com\/cdn\/shop\//, "https://cdn.shopify.com/s/files/1/0891/0536/7350/"),
      link: ["/collections/gifts-for-her", "/collections/viral-collection", "/collections/all"][i] || "/collections/all",
      ctaText: "Shop Now",
      placement: "hero",
      order: 20 + i,
      active: false,
    })),
  ]);

  // Coupons / offers (sandbox values).
  await M.Offer.insertMany([
    { title: "Flat 10% Off", subtitle: "On your first order, up to ₹200", code: "WELCOME10", discountType: "percent", value: 10, maxDiscount: 200, color: "#fdf0c2" },
    { title: "₹100 Off", subtitle: "On orders above ₹999", code: "FLAT100", discountType: "flat", value: 100, minOrder: 999, color: "#fde2e4" },
    { title: "15% Off Hampers", subtitle: "On orders above ₹1,499, up to ₹400", code: "HAMPER15", discountType: "percent", value: 15, minOrder: 1499, maxDiscount: 400, color: "#e2f0d9" },
    { title: "₹250 Off", subtitle: "On orders above ₹2,499", code: "BIG250", discountType: "flat", value: 250, minOrder: 2499, color: "#e3e8fd" },
  ]);

  // Home page sections (FNP-style layout).
  await M.Section.insertMany([
    { order: 0, type: "products", title: "Trending Gifts", subtitle: "Personalised jewellery and hampers everyone is gifting right now", collectionSlug: "trending-gifts", sort: "featured", limit: 15 },
    { order: 1, type: "collections", title: "Gifts For Every Occasion", subtitle: "" },
    { order: 2, type: "tabs", title: "Shop By Bestsellers", subtitle: "Our most-loved pieces, picked by thousands of happy customers", tabCollections: ["earrings", "rings", "bangles", "bracelets", "necklaces"], sort: "bestselling", limit: 10, background: "#f6f6ee" },
    { order: 3, type: "products", title: "Our Viral Collection", subtitle: "The pieces everyone is talking about", collectionSlug: "viral-collection", sort: "featured", limit: 10 },
    { order: 4, type: "offers", title: "Save More with Offers", subtitle: "" },
    { order: 5, type: "products", title: "Gifts For Her", subtitle: "", collectionSlug: "gifts-for-her", sort: "bestselling", limit: 10, background: "#fdf6f0" },
    { order: 6, type: "products", title: "Gifts For Him", subtitle: "", collectionSlug: "gifts-for-him", sort: "bestselling", limit: 10 },
    { order: 7, type: "products", title: "Birthday Hampers", subtitle: "Ready-to-gift birthday surprises", collectionSlug: "birthday-hampers", sort: "featured", limit: 10, background: "#f6f6ee" },
    { order: 8, type: "products", title: "Anniversary Hampers", subtitle: "", collectionSlug: "anniversary-hampers", sort: "featured", limit: 10 },
    { order: 9, type: "products", title: "Newly Launched", subtitle: "Fresh arrivals this season", collectionSlug: "all", sort: "newest", limit: 10, background: "#fdf6f0" },
  ]);

  // Info pages (editable in admin).
  const page = (slug, title, footerGroup, body) => ({ slug, title, footerGroup, body });
  await M.Page.insertMany([
    page("about-us", "About Us", "About Company", "House of Jewels brings together jewellery, personalised gifts and hampers for every occasion, from birthdays and anniversaries to just-because surprises.\n\nOnline payments are currently disabled, so orders are placed without payment."),
    page("contact-us", "Contact Us", "Need Help?", "Have a question about an order? Use the form below and our team will get back to you."),
    page("faq", "FAQs", "Need Help?", "How long does delivery take?\nMost orders are dispatched within 24 hours. Personalised items take 1–3 working days.\n\nCan I cancel my order?\nYes, you can cancel an order from My Orders until it is shipped.\n\nDo you take online payments?\nNot at the moment. Online payments are disabled, so orders are placed without payment."),
    page("shipping-policy", "Shipping Policy", "Policy Info", "Orders are dispatched within 24 hours. Personalised items are dispatched within 1–3 working days. Delivery usually takes 3–7 working days depending on your pincode."),
    page("return-policy", "Return & Refund Policy", "Policy Info", "Unused items in their original packaging can be returned within 7 days of delivery. Personalised items cannot be returned unless they arrive damaged."),
    page("terms", "Terms & Conditions", "Policy Info", "By using this site you agree to these terms. Online payments are currently disabled and orders are placed without payment."),
    page("privacy-policy", "Privacy Policy", "Policy Info", "We store only the details you enter (name, email, phone, addresses) to process your orders. Nothing is shared with third parties."),
  ]);

  // Site settings.
  await M.Settings.create({
    key: "site",
    siteName: "House of Jewels",
    tagline: "Jewellery & gifts for every occasion",
    announcements: [
      "Free delivery on all orders above ₹499",
      "Dispatch within 24 hours",
      "Personalised orders ship in 1–3 working days",
      "Use code WELCOME10 for 10% off your first order",
    ],
    supportEmail: "support@houseofjewels.test",
    supportPhone: "+91 00000 00000",
    address: "Sandbox Street, Test City, India",
    freeShippingAbove: 499,
    shippingFee: 49,
    testimonials: [],
  });

  // Test accounts (credentials live in .env.local).
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  await M.User.create({
    name: "Store Admin",
    email: adminEmail,
    passwordHash: await bcrypt.hash(adminPassword, 10),
    role: "admin",
  });
  if (process.env.TEST_CUSTOMER_EMAIL && process.env.TEST_CUSTOMER_PASSWORD) {
    await M.User.create({
      name: "Test Customer",
      email: process.env.TEST_CUSTOMER_EMAIL,
      phone: "9000000000",
      passwordHash: await bcrypt.hash(process.env.TEST_CUSTOMER_PASSWORD, 10),
      addresses: [{ name: "Test Customer", phone: "9000000000", line1: "12 Sandbox Lane", city: "New Delhi", state: "Delhi", pincode: "110001", isDefault: true }],
    });
  }

  await Promise.all(Object.values(M).map((m) => m.syncIndexes()));
  console.log(`Seeded ${cols.length + 1} collections, ${products.length} products, ${heroBanners.length + banners.length} banners.`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
