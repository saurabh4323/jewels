import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Subscriber } from "@/lib/models";
import { clean, jsonError } from "@/lib/auth";

export async function POST(request) {
  const { email: raw } = await request.json().catch(() => ({}));
  const email = clean(raw, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Please enter a valid email address.");
  await connectDB();
  await Subscriber.updateOne({ email }, { email }, { upsert: true });
  return NextResponse.json({ ok: true, message: "Thanks for subscribing!" });
}
