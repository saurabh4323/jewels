import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Settings } from "@/lib/models";
import { escapeRegex, jsonError, requireAdmin } from "@/lib/auth";
import { RESOURCES, SETTINGS_FIELDS } from "@/lib/adminConfig";
import { MODELS, coerce, sanitize } from "@/lib/adminServer";

// GET /api/admin/:resource?q=&page=&limit=   (list)
// GET /api/admin/settings                      (singleton)
export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { resource } = await params;
  await connectDB();

  if (resource === "settings") {
    return NextResponse.json({ item: await Settings.findOne({ key: "site" }).lean() });
  }
  const cfg = RESOURCES[resource];
  if (!cfg) return jsonError("Unknown resource.", 404);
  const Model = MODELS[resource];

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, parseInt(sp.get("page"), 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(sp.get("limit"), 10) || 25));
  const filter = {};
  if (q) filter.$or = cfg.searchFields.map((f) => ({ [f]: new RegExp(escapeRegex(q), "i") }));
  const extra = sp.get("filter");
  if (extra) {
    const [k, v] = extra.split(":");
    if (cfg.columns.includes(k) || k === "collections" || k === "status") filter[k] = v;
  }

  let query = Model.find(filter).sort(cfg.defaultSort).skip((page - 1) * limit).limit(limit);
  if (resource === "users") query = query.select("-passwordHash");
  if (resource === "reviews") query = query.populate("product", "title slug");
  const [items, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
  return NextResponse.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

// POST /api/admin/:resource  (create)
export async function POST(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { resource } = await params;
  const cfg = RESOURCES[resource];
  if (!cfg || cfg.noCreate) return jsonError("This resource cannot be created here.", 400);
  const body = await request.json().catch(() => ({}));
  const { data, error: msg } = sanitize(resource, body);
  if (msg) return jsonError(msg);
  await connectDB();
  try {
    const item = await MODELS[resource].create(data);
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    if (err.code === 11000) return jsonError(`A ${cfg.singular.toLowerCase()} with this ${Object.keys(err.keyPattern || { value: 1 })[0]} already exists.`, 409);
    return jsonError(err.message);
  }
}

// PUT /api/admin/settings  (update singleton)
export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { resource } = await params;
  if (resource !== "settings") return jsonError("Use /api/admin/:resource/:id to update.", 400);
  const body = await request.json().catch(() => ({}));
  const update = {};
  for (const f of SETTINGS_FIELDS) if (f.name in body) update[f.name] = coerce(f, body[f.name]);
  await connectDB();
  const item = await Settings.findOneAndUpdate({ key: "site" }, update, { new: true, upsert: true }).lean();
  return NextResponse.json({ item });
}
