import mongoose from "mongoose";

const cached = globalThis.__mongoose || (globalThis.__mongoose = { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local locally, or to your host's environment variables when deployed.");
  }
  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
      // Fail fast (instead of hanging ~30s) when the database is unreachable,
      // e.g. Atlas Network Access does not allow the server's IP.
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 10,
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

// Convert lean Mongo documents into plain JSON-safe objects for client components.
export function plain(doc) {
  return JSON.parse(JSON.stringify(doc));
}

// Remove credentials from any connection string that appears in an error message.
export function redact(text) {
  return String(text || "").replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/g, "$1***:***@");
}
