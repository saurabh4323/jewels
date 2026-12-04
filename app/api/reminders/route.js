import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Reminder } from "@/lib/models";
import { clean, jsonError, requireUser } from "@/lib/auth";

const OCCASIONS = ["Birthday", "Anniversary", "Wedding", "Valentine's Day", "Raksha Bandhan", "Mother's Day", "Father's Day", "Other"];

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  await connectDB();
  return NextResponse.json({ reminders: await Reminder.find({ user: user._id }).sort({ date: 1 }).lean(), occasions: OCCASIONS });
}

export async function POST(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const name = clean(body.name, 80);
  const date = clean(body.date, 10);
  const occasion = OCCASIONS.includes(body.occasion) ? body.occasion : "Other";
  if (!name) return jsonError("Please enter who the reminder is for.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return jsonError("Please pick a date.");
  await connectDB();
  const reminder = await Reminder.create({ user: user._id, name, date, occasion, note: clean(body.note, 300) });
  return NextResponse.json({ reminder }, { status: 201 });
}

export async function DELETE(request) {
  const { user, error } = await requireUser();
  if (error) return error;
  await connectDB();
  const r = await Reminder.deleteOne({ _id: request.nextUrl.searchParams.get("id"), user: user._id }).catch(() => ({ deletedCount: 0 }));
  if (!r.deletedCount) return jsonError("Reminder not found.", 404);
  return NextResponse.json({ ok: true });
}
