import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Cart, Product } from "@/lib/models";
import { clean, jsonError } from "@/lib/auth";
import { attachGuestCookie, getCartKey, loadCart } from "@/lib/cart";

export async function GET() {
  const { key } = await getCartKey();
  return NextResponse.json(await loadCart(key));
}

// Add an item: { productId, variant, qty, message, personalization }
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  if (!mongoose.isValidObjectId(body.productId)) return jsonError("Invalid product.");
  const qty = Math.min(20, Math.max(1, parseInt(body.qty, 10) || 1));

  await connectDB();
  const product = await Product.findOne({ _id: body.productId, active: true }).lean();
  if (!product) return jsonError("This product is no longer available.", 404);
  const variant = product.variants.find((v) => v.title === body.variant) || product.variants[0];
  if (!variant) return jsonError("This product has no purchasable option.");
  if (!variant.available) return jsonError("This option is out of stock.");
  const personalization = clean(body.personalization, 200);
  if (product.personalizable && body.requirePersonalization && !personalization) {
    return jsonError("Please enter the personalisation text.");
  }

  const { key, newGuest } = await getCartKey({ create: true });
  const cart = (await Cart.findOne({ key })) || new Cart({ key, items: [] });
  const existing = cart.items.find(
    (i) => String(i.product) === String(product._id) && i.variant === variant.title && (i.personalization || "") === personalization
  );
  if (existing) existing.qty = Math.min(20, existing.qty + qty);
  else
    cart.items.push({
      product: product._id,
      variant: variant.title,
      qty,
      message: clean(body.message, 300),
      personalization,
    });
  await cart.save();
  const res = NextResponse.json(await loadCart(key));
  return attachGuestCookie(res, newGuest);
}

// Update an item: { itemId, qty?, message? }
export async function PATCH(request) {
  const body = await request.json().catch(() => ({}));
  const { key } = await getCartKey();
  if (!key) return jsonError("Your cart is empty.", 404);
  await connectDB();
  const cart = await Cart.findOne({ key });
  const item = cart?.items.id(body.itemId);
  if (!item) return jsonError("Item not found in cart.", 404);
  if (body.qty !== undefined) {
    const qty = parseInt(body.qty, 10);
    if (!qty || qty < 1) item.deleteOne();
    else item.qty = Math.min(20, qty);
  }
  if (body.message !== undefined) item.message = clean(body.message, 300);
  await cart.save();
  return NextResponse.json(await loadCart(key));
}

// Remove an item (?itemId=...) or clear the cart (no itemId).
export async function DELETE(request) {
  const itemId = request.nextUrl.searchParams.get("itemId");
  const { key } = await getCartKey();
  if (!key) return NextResponse.json(await loadCart(null));
  await connectDB();
  const cart = await Cart.findOne({ key });
  if (cart) {
    if (itemId) cart.items.id(itemId)?.deleteOne();
    else {
      cart.items = [];
      cart.coupon = "";
    }
    await cart.save();
  }
  return NextResponse.json(await loadCart(key));
}
