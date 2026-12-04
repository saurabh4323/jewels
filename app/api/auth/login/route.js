import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { clean, jsonError, setSessionCookie } from "@/lib/auth";
import { mergeGuestCart } from "@/lib/cart";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const email = clean(body.email, 120).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) return jsonError("Email and password are required.");

  await connectDB();
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return jsonError("Incorrect email or password.", 401);
  }
  if (user.blocked) return jsonError("This account has been blocked.", 403);
  if (body.adminOnly && user.role !== "admin") return jsonError("This account does not have admin access.", 403);

  await mergeGuestCart(user._id);
  const res = NextResponse.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  return setSessionCookie(res, user);
}
