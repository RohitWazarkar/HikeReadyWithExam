// One-off: set a password on the seed admin account (admin@hikeready.dev) so
// admin login works. Uses the same salted-scrypt scheme as lib/auth.js.
//
// Usage:  node scripts/set-admin-password.mjs [password] [email]
//   defaults: password "Admin@123", email "admin@hikeready.dev"

import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");
const password = process.argv[2] || "Admin@123";
const email = (process.argv[3] || "admin@hikeready.dev").toLowerCase();

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const raw = await fs.readFile(USERS_FILE, "utf8");
const users = JSON.parse(raw);

const idx = users.findIndex((u) => (u.email || "").toLowerCase() === email);
if (idx === -1) {
  console.error(`No user found with email ${email}`);
  process.exit(1);
}

users[idx].passwordHash = hashPassword(password);
users[idx].role = users[idx].role || "Admin";

await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2) + "\n", "utf8");

console.log(`Password set for ${email} (role: ${users[idx].role}).`);
console.log(`Login with:  ${email}  /  ${password}`);
