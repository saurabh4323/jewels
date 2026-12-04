import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order, Product, Review } from "@/lib/models";
import { clean, jsonError, requireUser } from "@/lib/auth";
import { recomputeRating } from "@/lib/reviews";

export async function POST(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  if (!mongoose.isValidObjectId(body.productId)) return jsonError("Invalid product.");
  const rating = parseInt(body.rating, 10);
  if (!(rating >= 1 && rating <= 5)) return jsonError("Please choose a rating from 1 to 5 stars.");
  const text = clean(body.text, 1000);

  await connectDB();
  if (!(await Product.exists({ _id: body.productId }))) return jsonError("Product not found.", 404);
  if (await Review.exists({ product: body.productId, user: user._id })) {
    return jsonError("You have already reviewed this product.", 409);
  }
  const verified = await Order.exists({ user: user._id, "items.product": body.productId, status: { $ne: "cancelled" } });
  const review = await Review.create({
    product: body.productId,
    user: user._id,
    name: user.name + (verified ? " (Verified Buyer)" : ""),
    rating,
    text,
  });
  await recomputeRating(body.productId);
  return NextResponse.json({ review }, { status: 201 });
}
