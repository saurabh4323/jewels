import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "@/lib/session";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";

export async function getSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  await connectDB();
  const user = await User.findById(session.id).select("-passwordHash").lean();
  if (!user || user.blocked) return null;
  return user;
}

export function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("Please log in first.", 401) };
  return { user };
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) return { error: jsonError("Please log in first.", 401) };
  if (user.role !== "admin") return { error: jsonError("Admin access only.", 403) };
  return { user };
}

export async function setSessionCookie(response, user) {
  const token = await signSession({
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
  });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return response;
}

export function clean(value, max = 500) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
