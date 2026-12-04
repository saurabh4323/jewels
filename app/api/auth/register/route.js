import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { clean, jsonError, setSessionCookie } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const phone = clean(body.phone, 15);
  const password = typeof body.password === "string" ? body.password : "";

  if (!name) return jsonError("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Please enter a valid email address.");
  if (phone && !/^\d{10}$/.test(phone)) return jsonError("Phone number must be 10 digits.");
  if (password.length < 8) return jsonError("Password must be at least 8 characters.");

  await connectDB();
  if (await User.exists({ email })) return jsonError("An account with this email already exists.", 409);
  const user = await User.create({ name, email, phone, passwordHash: await bcrypt.hash(password, 10) });
  await mergeGuestCart(user._id);
  const res = NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } }, { status: 201 });
  return setSessionCookie(res, user);
}
