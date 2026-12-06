// Testing helper: set a KNOWN password on every user, then write a plaintext
// credentials file (data/TEST_CREDENTIALS.txt) so you can log in as anyone.
//
// WHY: passwords are stored as one-way scrypt hashes, so existing passwords
// can't be recovered. This resets them to known values for local testing.
//
// Convention: password = "Test@123" for everyone, EXCEPT the admin which keeps
// "Admin@123". Edit DEFAULT_PW / ADMIN_PW below if you want different ones.
//
// Usage:  node scripts/set-test-passwords.mjs
//
// WARNING: overwrites each user's password. Local/testing use only. The output
// .txt contains plaintext passwords — do not commit it (add to .gitignore).

import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const USERS_FILE = path.join(process.cwd(), "data", "users.json");
const OUT_FILE = path.join(process.cwd(), "data", "TEST_CREDENTIALS.txt");

const DEFAULT_PW = "Test@123";
const ADMIN_PW = "Admin@123";

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(pw), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const raw = await fs.readFile(USERS_FILE, "utf8");
const users = JSON.parse(raw);

const rows = [];
for (const u of users) {
  const pw = u.role === "Admin" ? ADMIN_PW : DEFAULT_PW;
  u.passwordHash = hashPassword(pw);
  rows.push({ name: u.name || "", email: u.email || "", role: u.role || "Learner", password: pw });
}

await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2) + "\n", "utf8");

// Build a readable credentials file.
const line = (r) =>
  `${(r.role).padEnd(8)} | ${(r.email).padEnd(34)} | ${r.password.padEnd(10)} | ${r.name}`;

const admins = rows.filter((r) => r.role === "Admin");
const others = rows.filter((r) => r.role !== "Admin");

const text = [
  "HikeReady — TEST LOGIN CREDENTIALS",
  "(local testing only; passwords were reset by scripts/set-test-passwords.mjs)",
  "Generated: " + new Date().toISOString(),
  "",
  "Admin login: /login -> click 'Admin' (top-right) -> use an Admin row below.",
  "Student login: /login -> use any row.",
  "",
  "ROLE     | EMAIL                               | PASSWORD   | NAME",
  "-".repeat(90),
  ...admins.map(line),
  ...others.map(line),
  "",
].join("\n");

await fs.writeFile(OUT_FILE, text, "utf8");

console.log(`Reset ${rows.length} user passwords.`);
console.log(`Credentials written to: data/TEST_CREDENTIALS.txt`);
console.log("");
console.log(text);
