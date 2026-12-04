// End-to-end API test. Run against a running server after `npm run seed`:
//   node scripts/e2e.mjs [baseUrl]
import fs from "node:fs";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const env = Object.fromEntries(
  fs.readFileSync(path.join(root, ".env.local"), "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)])
);

class Client {
  jar = {};
  async req(method, url, body) {
    const res = await fetch(BASE + url, {
      method,
      redirect: "manual",
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), Cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join("; ") },
      body: body ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const [kv] = c.split(";");
      const [k, v] = kv.split("=");
      if (v) this.jar[k] = v; else delete this.jar[k];
    }
    const text = await res.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: res.status, data, location: res.headers.get("location") };
  }
}

let pass = 0, fail = 0;
function check(name, cond, extra = "") {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name} ${extra}`); }
}

const guest = new Client();
const cust = new Client();
const admin = new Client();

console.log("Pages");
for (const p of ["/", "/collections/all", "/collections/earrings", "/search?q=ring", "/offers", "/pages/about-us", "/pages/contact-us", "/cart", "/login", "/register", "/admin/login"]) {
  const r = await guest.req("GET", p);
  check(`GET ${p} -> 200`, r.status === 200, r.status);
}
const home = await guest.req("GET", "/");
check("home shows store name", String(home.data).includes("House of Jewels"));
check("home shows a product image from the catalog", String(home.data).includes("cdn.shopify.com"));
check("unknown product -> 404", (await guest.req("GET", "/product/does-not-exist")).status === 404);

console.log("Access control");
let r = await guest.req("GET", "/account");
check("guest /account redirects to login", r.status === 307 && r.location.includes("/login"));
r = await guest.req("GET", "/admin");
check("guest /admin redirects to admin login", r.status === 307 && r.location.includes("/admin/login"));
check("guest admin API -> 401", (await guest.req("GET", "/api/admin/products")).status === 401);

console.log("Search & catalog");
r = await guest.req("GET", "/api/search?q=ring");
check("search returns results", r.data.items?.length > 0);
const product = r.data.items[0];
const pdp = await guest.req("GET", `/product/${product.slug}`);
check("product page renders", pdp.status === 200 && String(pdp.data).includes("Add To Cart"));

console.log("Guest cart");
const admins = new Client();
await admins.req("POST", "/api/auth/login", { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD });
const prodList = await admins.req("GET", "/api/admin/products?q=&limit=200");
const simple = prodList.data.items.find((p) => p.active && !p.personalizable && p.variants.length === 1 && p.variants[0].available && p.variants[0].price >= 300);
const pers = prodList.data.items.find((p) => p.active && p.personalizable && p.variants.some((v) => v.available));
r = await guest.req("POST", "/api/cart", { productId: simple._id, qty: 2, message: "Happy birthday!" });
check("guest add to cart", r.status === 200 && r.data.count === 2, JSON.stringify(r.data).slice(0, 200));
check("guest cart cookie set", !!guest.jar.hoj_cart);
if (pers) {
  r = await guest.req("POST", "/api/cart", { productId: pers._id, requirePersonalization: true });
  check("personalised item requires text", r.status === 400);
}
r = await guest.req("POST", "/api/orders", {});
check("guest cannot place order -> 401", r.status === 401);

console.log("Register (guest cart merges)");
cust.jar = { ...guest.jar };
const email = `rl_${Date.now()}@houseofjewels.test`;
r = await cust.req("POST", "/api/auth/register", { name: "RL Agent", email, password: "short" });
check("short password rejected", r.status === 400);
r = await cust.req("POST", "/api/auth/register", { name: "RL Agent", email, password: "agentpass123" });
check("register ok", r.status === 201);
r = await cust.req("GET", "/api/cart");
check("guest cart merged into account", r.data.count === 2, r.data.count);
check("duplicate email rejected", (await new Client().req("POST", "/api/auth/register", { name: "x", email, password: "agentpass123" })).status === 409);

console.log("Cart operations & coupons");
const itemId = r.data.items[0].id;
r = await cust.req("PATCH", "/api/cart", { itemId, qty: 3 });
check("update qty", r.data.count === 3);
r = await cust.req("POST", "/api/cart/coupon", { code: "NOPE" });
check("invalid coupon rejected", r.status === 400);
r = await cust.req("POST", "/api/cart/coupon", { code: "welcome10" });
check("coupon WELCOME10 applied", r.status === 200 && r.data.discount > 0, JSON.stringify(r.data).slice(0, 200));
const expectedDiscount = Math.min(Math.round(r.data.subtotal * 0.1), 200);
check("discount = 10% capped at 200", r.data.discount === expectedDiscount, `${r.data.discount} vs ${expectedDiscount}`);
check("total = subtotal - discount + shipping", r.data.total === r.data.subtotal - r.data.discount + r.data.shipping);

console.log("Wishlist, addresses, reminders");
r = await cust.req("POST", "/api/account/wishlist", { productId: simple._id });
check("wishlist add", r.data.added === true);
r = await cust.req("POST", "/api/account/addresses", { name: "RL Agent", phone: "12345", line1: "1 Test Rd", city: "Pune", state: "Maharashtra", pincode: "411001" });
check("bad phone rejected", r.status === 400);
r = await cust.req("POST", "/api/account/addresses", { name: "RL Agent", phone: "9876543210", line1: "1 Test Rd", city: "Pune", state: "Maharashtra", pincode: "411001" });
check("address saved as default", r.status === 200 && r.data.addresses[0].isDefault);
const addressId = r.data.addresses[0]._id;
r = await cust.req("POST", "/api/reminders", { name: "Mom", occasion: "Birthday", date: "2027-03-14" });
check("reminder added", r.status === 201);

console.log("Checkout");
r = await cust.req("POST", "/api/orders", { addressId, deliveryDate: "2000-01-01" });
check("past delivery date rejected", r.status === 400);
const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
r = await cust.req("POST", "/api/orders", { addressId, deliveryDate: tomorrow, deliverySlot: "Evening (4 PM – 9 PM)" });
check("test order placed", r.status === 201, JSON.stringify(r.data).slice(0, 200));
const order = r.data.order;
check("order has payment disabled", order.paymentStatus.includes("disabled"));
check("cart emptied after order", (await cust.req("GET", "/api/cart")).data.count === 0);
check("order listed", (await cust.req("GET", "/api/orders")).data.orders.length === 1);
check("other users cannot see order", (await guest.req("GET", `/api/orders/${order._id}`)).status === 401);

console.log("Reviews");
r = await cust.req("POST", "/api/reviews", { productId: simple._id, rating: 5, text: "Lovely finish." });
check("review posted (verified buyer)", r.status === 201 && r.data.review.name.includes("Verified"));
check("second review blocked", (await cust.req("POST", "/api/reviews", { productId: simple._id, rating: 4 })).status === 409);

console.log("Admin");
check("customer blocked from admin API -> 403", (await cust.req("GET", "/api/admin/products")).status === 403);
r = await admin.req("POST", "/api/auth/login", { email: env.ADMIN_EMAIL, password: "wrong" });
check("admin wrong password -> 401", r.status === 401);
r = await admin.req("POST", "/api/auth/login", { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD, adminOnly: true });
check("admin login", r.status === 200);
check("admin dashboard page", (await admin.req("GET", "/admin")).status === 200);
r = await admin.req("GET", "/api/admin/stats");
check("stats show the order", r.data.orders >= 1 && r.data.revenue > 0);

r = await admin.req("POST", "/api/admin/products", { title: "RL Test Ring", description: "Created by e2e", images: [simple.images[0]], variants: [{ title: "Default", price: 499, compareAtPrice: 999 }], collections: ["rings"] });
check("admin create product", r.status === 201 && r.data.item.slug === "rl-test-ring", JSON.stringify(r.data).slice(0, 200));
const newId = r.data.item._id;
check("new product page live", (await guest.req("GET", "/product/rl-test-ring")).status === 200);
r = await admin.req("PUT", `/api/admin/products/${newId}`, { title: "RL Test Ring Updated", variants: [{ title: "Default", price: 599 }] });
check("admin edit product", r.status === 200 && r.data.item.variants[0].price === 599);
r = await admin.req("PUT", `/api/admin/products/${newId}`, { active: false });
check("admin hide product", r.status === 200);
check("hidden product -> 404 on store", (await guest.req("GET", "/product/rl-test-ring")).status === 404);
check("admin delete product", (await admin.req("DELETE", `/api/admin/products/${newId}`)).status === 200);

r = await admin.req("POST", "/api/admin/banners", { image: simple.images[0], title: "E2E Banner", subtitle: "Test", placement: "hero", order: 99 });
check("admin create banner", r.status === 201);
check("banner appears on home", String((await guest.req("GET", "/")).data).includes("E2E Banner"));
await admin.req("DELETE", `/api/admin/banners/${r.data.item._id}`);

r = await admin.req("POST", "/api/admin/offers", { title: "E2E 50 off", code: "e2e50", discountType: "flat", value: 50 });
check("admin create offer (code uppercased)", r.status === 201 && r.data.item.code === "E2E50");
check("duplicate coupon code rejected", (await admin.req("POST", "/api/admin/offers", { title: "dup", code: "E2E50", value: 1 })).status === 409);
await admin.req("DELETE", `/api/admin/offers/${r.data.item._id}`);

r = await admin.req("PUT", "/api/admin/settings", { announcements: ["E2E announcement"], siteName: "House of Jewels" });
check("admin update settings", r.status === 200 && r.data.item.announcements[0] === "E2E announcement");
check("announcement visible on store", String((await guest.req("GET", "/")).data).includes("E2E announcement"));

r = await admin.req("PUT", `/api/admin/orders/${order._id}`, { status: "shipped" });
check("admin updates order status", r.status === 200 && r.data.item.status === "shipped");
r = await cust.req("PATCH", `/api/orders/${order._id}`, { action: "cancel" });
check("customer cannot cancel shipped order", r.status === 400);

const meAdmin = (await admin.req("GET", "/api/auth/me")).data.user;
check("admin cannot demote self", (await admin.req("PUT", `/api/admin/users/${meAdmin._id}`, { role: "customer" })).status === 400);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
