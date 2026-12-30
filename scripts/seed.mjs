// Resets the database to a known state (wipes and reloads everything):
//   npm run seed
// Against a cloud DB, set MONGODB_URI / ADMIN_EMAIL / ADMIN_PASSWORD as env vars first.
import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import * as M from "../lib/models.js";
import { replaceCatalog } from "./catalog.mjs";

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

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected. Resetting collections...");
  for (const m of Object.values(M)) await m.deleteMany({});

  // Products, categories, hero banners and home sections (seed/raw/catalog.json).
  const counts = await replaceCatalog(M, path.join(root, "seed", "raw", "catalog.json"));

  // Coupons / offers (sandbox values).
  await M.Offer.insertMany([
    { title: "Flat 10% Off", subtitle: "On your first order, up to ₹200", code: "WELCOME10", discountType: "percent", value: 10, maxDiscount: 200, color: "#fdf0c2" },
    { title: "₹100 Off", subtitle: "On orders above ₹999", code: "FLAT100", discountType: "flat", value: 100, minOrder: 999, color: "#fde2e4" },
    { title: "15% Off Hampers", subtitle: "On orders above ₹1,499, up to ₹400", code: "HAMPER15", discountType: "percent", value: 15, minOrder: 1499, maxDiscount: 400, color: "#e2f0d9" },
    { title: "₹250 Off", subtitle: "On orders above ₹2,499", code: "BIG250", discountType: "flat", value: 250, minOrder: 2499, color: "#e3e8fd" },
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
  console.log("Seeded", counts);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
