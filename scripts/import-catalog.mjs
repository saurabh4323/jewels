// Replaces the catalogue in the configured database, keeping users, orders, carts, offers, pages and settings:
//   npm run import-catalog
import fs from "node:fs";
import mongoose from "mongoose";
import * as M from "../lib/models.js";
import { replaceCatalog } from "./catalog.mjs";

const uri = process.env.MONGODB_URI || fs.readFileSync(new URL("../.env.local", import.meta.url), "utf8").match(/^MONGODB_URI=(.*)$/m)?.[1].trim();
if (!uri) throw new Error("Missing MONGODB_URI. Set it in .env.local or as an environment variable.");
await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
try {
  console.log("Imported", await replaceCatalog(M, new URL("../seed/raw/catalog.json", import.meta.url)));
} finally {
  await mongoose.disconnect();
}
