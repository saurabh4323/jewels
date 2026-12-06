import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Contact, Order, Product, Review, Subscriber, User } from "@/lib/models";
import { requireAdmin } from "@/lib/auth";

const DAYS = 14;
const TZ = "Asia/Kolkata";
const dayKey = (d) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  await connectDB();
  const now = Date.now();
  const keys = Array.from({ length: DAYS }, (_, i) => dayKey(new Date(now - (DAYS - 1 - i) * 864e5)));
  const since = new Date(now - DAYS * 864e5);
  const [products, activeProducts, customers, orders, revenue, byStatus, recent, lowStock, openMessages, reviews, pendingReviews, subscribers, daily, topProducts] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ active: true }),
    User.countDocuments({ role: "customer" }),
    Order.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: null, t: { $sum: "$total" }, n: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.find().sort({ createdAt: -1 }).limit(6).select("number address.name total status createdAt items.qty").lean(),
    Product.find({ stock: { $lt: 10 } }).sort({ stock: 1 }).select("title slug stock images").limit(8).lean(),
    Contact.countDocuments({ resolved: false }),
    Review.countDocuments(),
    Review.countDocuments({ approved: false }),
    Subscriber.countDocuments(),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $ne: "cancelled" } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } }, t: { $sum: "$total" }, n: { $sum: 1 } } },
    ]),
    Product.find({ active: true }).sort({ sold: -1 }).select("title slug images sold").limit(5).lean(),
  ]);

  const byDay = Object.fromEntries(daily.map((d) => [d._id, d]));
  const series = keys.map((day) => ({ day, revenue: byDay[day]?.t || 0, orders: byDay[day]?.n || 0 }));

  return NextResponse.json({
    products,
    activeProducts,
    customers,
    orders,
    revenue: revenue[0]?.t || 0,
    paidOrders: revenue[0]?.n || 0,
    byStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.n])),
    recent,
    lowStock: lowStock.map((p) => ({ _id: p._id, title: p.title, slug: p.slug, stock: p.stock, image: p.images?.[0] || "" })),
    topProducts: topProducts.map((p) => ({ _id: p._id, title: p.title, slug: p.slug, sold: p.sold || 0, image: p.images?.[0] || "" })),
    openMessages,
    reviews,
    pendingReviews,
    subscribers,
    series,
  });
}
