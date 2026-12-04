import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Product } from "@/lib/models";
import { jsonError, requireAdmin } from "@/lib/auth";
import { RESOURCES } from "@/lib/adminConfig";
import { MODELS, sanitize } from "@/lib/adminServer";
import { recomputeRating } from "@/lib/reviews";

async function resolve(params) {
  const { resource, id } = await params;
  const cfg = RESOURCES[resource];
  if (!cfg) return { error: jsonError("Unknown resource.", 404) };
  if (!mongoose.isValidObjectId(id)) return { error: jsonError("Invalid id.", 400) };
  await connectDB();
  return { resource, id, cfg, Model: MODELS[resource] };
}

export async function GET(_request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const r = await resolve(params);
  if (r.error) return r.error;
  let q = r.Model.findById(r.id);
  if (r.resource === "users") q = q.select("-passwordHash");
  if (r.resource === "orders") q = q.populate("user", "name email phone");
  const item = await q.lean();
  if (!item) return jsonError("Not found.", 404);
  return NextResponse.json({ item });
}

export async function PUT(request, { params }) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  const r = await resolve(params);
  if (r.error) return r.error;
  const body = await request.json().catch(() => ({}));
  const { data, error: msg } = sanitize(r.resource, body, { partial: true });
  if (msg) return jsonError(msg);

  if (r.resource === "users" && String(r.id) === String(user._id) && (data.role === "customer" || data.blocked)) {
    return jsonError("You cannot remove admin access from, or block, your own account.");
  }

  const doc = await r.Model.findById(r.id);
  if (!doc) return jsonError("Not found.", 404);
  const prevStatus = doc.status;
  doc.set(data);
  if (r.resource === "orders" && data.status && data.status !== prevStatus) {
    doc.history.push({ status: data.status, at: new Date() });
    if (data.status === "cancelled") {
      await Promise.all(doc.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { sold: -i.qty, stock: i.qty } })));
    }
  }
  try {
    await doc.save();
  } catch (err) {
    if (err.code === 11000) return jsonError(`Another ${r.cfg.singular.toLowerCase()} already uses this value.`, 409);
    return jsonError(err.message);
  }
  if (r.resource === "reviews") await recomputeRating(doc.product);
  return NextResponse.json({ item: doc });
}

export async function DELETE(_request, { params }) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  const r = await resolve(params);
  if (r.error) return r.error;
  if (r.resource === "users" && String(r.id) === String(user._id)) return jsonError("You cannot delete your own account.");
  const doc = await r.Model.findByIdAndDelete(r.id);
  if (!doc) return jsonError("Not found.", 404);
  if (r.resource === "reviews") await recomputeRating(doc.product);
  if (r.resource === "collections") {
    await Product.updateMany({ collections: doc.slug }, { $pull: { collections: doc.slug } });
  }
  return NextResponse.json({ ok: true });
}
