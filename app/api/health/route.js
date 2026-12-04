import { NextResponse } from "next/server";
import { connectDB, redact } from "@/lib/db";
import { Product, Settings, User } from "@/lib/models";

// Deployment diagnostics: which env vars are set and whether MongoDB is reachable.
// Never returns secret values.
export async function GET() {
  const uri = process.env.MONGODB_URI || "";
  const dbName = (uri.match(/mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/) || [])[1] || "";
  const report = {
    env: {
      MONGODB_URI: uri ? "set" : "MISSING",
      databaseNameInUri: dbName || "MISSING (add /house_of_jewels before the ?)",
      AUTH_SECRET: !process.env.AUTH_SECRET ? "MISSING" : process.env.AUTH_SECRET.length < 32 ? "TOO SHORT (needs 32+ chars)" : "set",
    },
    db: { ok: false },
  };

  const started = Date.now();
  try {
    await connectDB();
    const [products, admins, settings] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments({ role: "admin" }),
      Settings.countDocuments(),
    ]);
    report.db = { ok: true, ms: Date.now() - started, products, admins, settings };
    if (!products) report.db.hint = "Connected, but the database is empty. Run `npm run seed` against this MONGODB_URI.";
  } catch (err) {
    const msg = redact(err.message);
    report.db = { ok: false, ms: Date.now() - started, error: `${err.name}: ${msg}` };
    if (/Server selection timed out|ECONNREFUSED|ETIMEDOUT|whitelist|IP/i.test(msg)) {
      report.db.hint = "Atlas is blocking this server. In Atlas → Network Access, add 0.0.0.0/0 (allow access from anywhere).";
    } else if (/auth|bad auth|Authentication failed/i.test(msg)) {
      report.db.hint = "Wrong database username or password in MONGODB_URI.";
    } else if (/querySrv|ENOTFOUND/i.test(msg)) {
      report.db.hint = "The cluster host name in MONGODB_URI is wrong.";
    }
  }
  return NextResponse.json(report, { status: report.db.ok ? 200 : 503 });
}
