import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { clean, jsonError, requireUser } from "@/lib/auth";

function parseAddress(a = {}) {
  const address = {
    name: clean(a.name, 80),
    phone: clean(a.phone, 15),
    line1: clean(a.line1, 200),
    line2: clean(a.line2, 200),
    city: clean(a.city, 80),
    state: clean(a.state, 80),
    pincode: clean(a.pincode, 6),
    isDefault: !!a.isDefault,
  };
  if (!address.name || !address.line1 || !address.city || !address.state) return { error: "Please fill in all required fields." };
  if (!/^\d{10}$/.test(address.phone)) return { error: "Phone number must be 10 digits." };
  if (!/^\d{6}$/.test(address.pincode)) return { error: "Pincode must be 6 digits." };
  return { address };
}

async function save(doc, address) {
  if (address.isDefault) doc.addresses.forEach((a) => (a.isDefault = false));
  if (!doc.addresses.some((a) => a.isDefault) && doc.addresses.length) doc.addresses[0].isDefault = true;
  await doc.save();
  return NextResponse.json({ addresses: doc.addresses });
}

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  return NextResponse.json({ addresses: user.addresses || [] });
}

export async function POST(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const { address, error: msg } = parseAddress(await request.json().catch(() => ({})));
  if (msg) return jsonError(msg);
  await connectDB();
  const doc = await User.findById(user._id);
  if (!doc.addresses.length) address.isDefault = true;
  if (address.isDefault) doc.addresses.forEach((a) => (a.isDefault = false));
  doc.addresses.push(address);
  return save(doc, address);
}

export async function PUT(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const { address, error: msg } = parseAddress(body);
  if (msg) return jsonError(msg);
  await connectDB();
  const doc = await User.findById(user._id);
  const existing = doc.addresses.id(body._id);
  if (!existing) return jsonError("Address not found.", 404);
  if (address.isDefault) doc.addresses.forEach((a) => (a.isDefault = false));
  existing.set(address);
  return save(doc, address);
}

export async function DELETE(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const id = request.nextUrl.searchParams.get("id");
  await connectDB();
  const doc = await User.findById(user._id);
  const existing = doc.addresses.id(id);
  if (!existing) return jsonError("Address not found.", 404);
  existing.deleteOne();
  return save(doc, {});
}
