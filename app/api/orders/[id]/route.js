import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Order, Product } from "@/lib/models";
import { jsonError, requireUser } from "@/lib/auth";

async function findOwnOrder(id, user) {
  if (!mongoose.isValidObjectId(id)) return null;
  await connectDB();
  return Order.findOne({ _id: id, user: user._id });
}

export async function GET(_request, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const order = await findOwnOrder((await params).id, user);
  if (!order) return jsonError("Order not found.", 404);
  return NextResponse.json({ order });
}

// Customers can cancel an order until it ships.
export async function PATCH(request, { params }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const order = await findOwnOrder((await params).id, user);
  if (!order) return jsonError("Order not found.", 404);
  if (body.action !== "cancel") return jsonError("Unsupported action.");
  if (!["placed", "confirmed", "packed"].includes(order.status)) {
    return jsonError(`This order is already ${order.status} and cannot be cancelled.`);
  }
  order.status = "cancelled";
  order.history.push({ status: "cancelled", at: new Date() });
  await order.save();
  await Promise.all(
    order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { sold: -i.qty, stock: i.qty } }))
  );
  return NextResponse.json({ order });
}
