import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Contact } from "@/lib/models";
import { clean, jsonError } from "@/lib/auth";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const message = clean(body.message, 2000);
  if (!name || !message) return jsonError("Please enter your name and message.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Please enter a valid email address.");
  await connectDB();
  await Contact.create({ name, email, phone: clean(body.phone, 15), message });
  return NextResponse.json({ ok: true, message: "Thanks! We will get back to you soon." }, { status: 201 });
}
