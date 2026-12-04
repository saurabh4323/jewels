import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Cart, Offer } from "@/lib/models";
import { clean, jsonError } from "@/lib/auth";
import { couponDiscount, getCartKey, loadCart } from "@/lib/cart";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const code = clean(body.code, 30).toUpperCase();
  if (!code) return jsonError("Please enter a coupon code.");
  const { key } = await getCartKey();
  if (!key) return jsonError("Your cart is empty.");
  await connectDB();
  const offer = await Offer.findOne({ code }).lean();
  const current = await loadCart(key);
  if (!current.items.length) return jsonError("Your cart is empty.");
  const { error } = couponDiscount(offer, current.subtotal);
  if (error) return jsonError(offer ? error : "This coupon code is not valid.");
  await Cart.updateOne({ key }, { coupon: code });
  return NextResponse.json(await loadCart(key));
}

export async function DELETE() {
  const { key } = await getCartKey();
  if (key) {
    await connectDB();
    await Cart.updateOne({ key }, { coupon: "" });
  }
  return NextResponse.json(await loadCart(key));
}
