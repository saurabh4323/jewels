import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Contact, Order, Product, Review, User } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  await connectDB();
  const [products, activeProducts, customers, orders, revenue, byStatus, recent, lowStock, openMessages, reviews] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ active: true }),
    User.countDocuments({ role: "customer" }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: null, t: { $sum: "$total" } } }]),
    Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    Product.find({ stock: { $lt: 10 } }).select("title slug stock").limit(10).lean(),
    Contact.countDocuments({ resolved: false }),
    Review.countDocuments(),
  ]);
  return NextResponse.json({
    products,
    activeProducts,
    customers,
    orders,
    revenue: revenue[0]?.t || 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
    recent,
    lowStock,
    openMessages,
    reviews,
  });
}
