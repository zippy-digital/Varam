import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./config/db.js";
import Admin from "./models/Admin.js";

await connectDB();
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env");
}
const email = ADMIN_EMAIL.toLowerCase().trim();
const password = await bcrypt.hash(ADMIN_PASSWORD, 12);
await Admin.findOneAndUpdate({ email }, { name: ADMIN_NAME, email, password, role: "admin" }, { upsert: true, new: true, setDefaultsOnInsert: true });
console.log(`Admin account ready for ${email}`);
await (await import("mongoose")).default.disconnect();