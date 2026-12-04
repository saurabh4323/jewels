import mongoose from "mongoose";
import { Product, Review } from "@/lib/models";

export async function recomputeRating(productId) {
  const agg = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)), approved: true } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: Math.round((agg[0]?.avg || 0) * 10) / 10, reviewCount: agg[0]?.n || 0 }
  );
}
