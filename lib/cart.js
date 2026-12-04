import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import { Cart, Offer, Settings } from "@/lib/models";
import { getSession } from "@/lib/auth";

export const CART_COOKIE = "hoj_cart";

// Logged-in users get a cart keyed by user id; guests get one keyed by a random cookie id.
export async function getCartKey({ create = false } = {}) {
  const session = await getSession();
  if (session) return { key: `user:${session.id}`, session };
  const store = await cookies();
  let guest = store.get(CART_COOKIE)?.value;
  let newGuest = null;
  if (!guest && create) {
    guest = crypto.randomUUID();
    newGuest = guest;
  }
  return { key: guest ? `guest:${guest}` : null, newGuest };
}

export function attachGuestCookie(response, newGuest) {
  if (newGuest) {
    response.cookies.set(CART_COOKIE, newGuest, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

// Move a guest cart into the user's cart after login/registration.
export async function mergeGuestCart(userId) {
  const store = await cookies();
  const guest = store.get(CART_COOKIE)?.value;
  if (!guest) return;
  await connectDB();
  const guestCart = await Cart.findOne({ key: `guest:${guest}` });
  if (!guestCart || !guestCart.items.length) return;
  const userKey = `user:${userId}`;
  const userCart = (await Cart.findOne({ key: userKey })) || new Cart({ key: userKey, items: [] });
  for (const item of guestCart.items) {
    const existing = userCart.items.find(
      (i) => String(i.product) === String(item.product) && i.variant === item.variant
    );
    if (existing) existing.qty += item.qty;
    else userCart.items.push(item);
  }
  await userCart.save();
  await guestCart.deleteOne();
}

export function couponDiscount(offer, subtotal) {
  if (!offer || !offer.active) return { discount: 0, error: "Invalid coupon." };
  if (offer.expiresAt && new Date(offer.expiresAt) < new Date()) return { discount: 0, error: "This coupon has expired." };
  if (subtotal < (offer.minOrder || 0)) {
    return { discount: 0, error: `Add items worth ₹${offer.minOrder - subtotal} more to use this coupon.` };
  }
  let discount = offer.discountType === "percent" ? (subtotal * offer.value) / 100 : offer.value;
  if (offer.maxDiscount > 0) discount = Math.min(discount, offer.maxDiscount);
  return { discount: Math.round(Math.min(discount, subtotal)), error: null };
}

// Build a priced cart view from the DB cart (always re-reads live product prices).
export async function loadCart(key) {
  await connectDB();
  const settings = (await Settings.findOne({ key: "site" }).lean()) || {};
  const empty = { items: [], count: 0, subtotal: 0, discount: 0, shipping: 0, total: 0, coupon: "", couponError: null };
  if (!key) return empty;
  const cart = await Cart.findOne({ key }).populate("items.product").lean();
  if (!cart) return empty;

  const items = [];
  for (const item of cart.items) {
    const p = item.product;
    if (!p || !p.active) continue;
    const variant = p.variants.find((v) => v.title === item.variant) || p.variants[0];
    if (!variant) continue;
    items.push({
      id: String(item._id),
      productId: String(p._id),
      slug: p.slug,
      title: p.title,
      image: p.images[0] || "",
      variant: variant.title,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice,
      available: variant.available,
      qty: item.qty,
      message: item.message,
      personalization: item.personalization,
      lineTotal: variant.price * item.qty,
    });
  }
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  let discount = 0;
  let couponError = null;
  if (cart.coupon) {
    const offer = await Offer.findOne({ code: cart.coupon }).lean();
    const r = couponDiscount(offer, subtotal);
    discount = r.discount;
    couponError = r.error;
  }
  const freeAbove = settings.freeShippingAbove ?? 0;
  const shipping = subtotal === 0 || freeAbove === 0 || subtotal >= freeAbove ? 0 : settings.shippingFee ?? 0;
  return {
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal,
    discount,
    shipping,
    total: Math.max(0, subtotal - discount + shipping),
    coupon: cart.coupon,
    couponError,
  };
}
