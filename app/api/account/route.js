import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { clean, jsonError, requireUser, setSessionCookie } from "@/lib/auth";

// Update profile (name, phone) and optionally change password.
export async function PATCH(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  await connectDB();
  const doc = await User.findById(user._id);

  if (body.name !== undefined) {
    const name = clean(body.name, 80);
    if (!name) return jsonError("Name cannot be empty.");
    doc.name = name;
  }
  if (body.phone !== undefined) {
    const phone = clean(body.phone, 15);
    if (phone && !/^\d{10}$/.test(phone)) return jsonError("Phone number must be 10 digits.");
    doc.phone = phone;
  }
  if (body.newPassword) {
    if (!(await bcrypt.compare(body.currentPassword || "", doc.passwordHash))) {
      return jsonError("Current password is incorrect.", 401);
    }
    if (body.newPassword.length < 8) return jsonError("New password must be at least 8 characters.");
    doc.passwordHash = await bcrypt.hash(body.newPassword, 10);
  }
  await doc.save();
  const res = NextResponse.json({ user: { name: doc.name, email: doc.email, phone: doc.phone } });
  return setSessionCookie(res, doc);
}
