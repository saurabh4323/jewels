import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Product, User } from "@/lib/models";
import { jsonError, requireUser } from "@/lib/auth";

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await connectDB();
  const products = await Product.find({ _id: { $in: user.wishlist }, active: true }).lean();
  return NextResponse.json({ ids: user.wishlist.map(String), products });
}

// Toggle a product in the wishlist: { productId }
export async function POST(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { productId } = await request.json().catch(() => ({}));
  if (!mongoose.isValidObjectId(productId)) return jsonError("Invalid product.");
  await connectDB();
  if (!(await Product.exists({ _id: productId }))) return jsonError("Product not found.", 404);
  const has = user.wishlist.some((id) => String(id) === productId);
  await User.updateOne({ _id: user._id }, has ? { $pull: { wishlist: productId } } : { $addToSet: { wishlist: productId } });
  const updated = await User.findById(user._id).select("wishlist").lean();
  return NextResponse.json({ ids: updated.wishlist.map(String), added: !has });
}
