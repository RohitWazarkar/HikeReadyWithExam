// -----------------------------------------------------------------------------
// Session helpers (JSON-backed for now).
//
// Auth is simplified: there is no OTP/email verification. Registration creates
// the user directly and starts a session; login finds the user by email and
// starts a session. This module only handles the signed session cookie.
//
// Sessions are a signed cookie (HMAC) holding the user id.
// -----------------------------------------------------------------------------

import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db.js";

export const SESSION_COOKIE = "hikeready-session";

// Server secret for signing. Falls back to a dev value if unset (fine for local
// JSON; set AUTH_SECRET in production).
const SECRET = process.env.AUTH_SECRET || "hikeready-dev-secret-change-me";

// --- Session (signed cookie) ------------------------------------------------
function sign(value) {
  const sig = crypto.createHmac("sha256", SECRET).update(value).digest("hex").slice(0, 32);
  return `${value}.${sig}`;
}
function unsign(signed) {
  if (!signed || !signed.includes(".")) return null;
  const idx = signed.lastIndexOf(".");
  const value = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac("sha256", SECRET).update(value).digest("hex").slice(0, 32);
  return sig === expected ? value : null;
}

// --- Passwords (salted scrypt, no external deps) ----------------------------
// Stored as "salt:derivedKey", both hex. scrypt is intentionally slow, which
// makes brute-forcing stored hashes expensive.
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== "string" || !stored.includes(":")) return false;
  const [salt, derivedHex] = stored.split(":");
  try {
    const derived = Buffer.from(derivedHex, "hex");
    const check = crypto.scryptSync(String(password), salt, 64);
    // Constant-time compare (lengths must match first).
    return derived.length === check.length && crypto.timingSafeEqual(derived, check);
  } catch {
    return false;
  }
}

export async function setSession(userId) {
  const store = await cookies();
  store.set(SESSION_COOKIE, sign(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

// Returns the logged-in user (without sensitive fields) or null.
export async function getCurrentUser() {
  try {
    const store = await cookies();
    const raw = store.get(SESSION_COOKIE)?.value;
    const userId = raw ? unsign(raw) : null;
    if (!userId) return null;
    const user = await db.users.findById(userId);
    return user ?? null;
  } catch {
    return null;
  }
}

// Guard for protected pages: returns the logged-in user, or redirects to
// /login when there is no valid session. Call at the top of a server component
// for any route that should require login.
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Guard for admin-only pages: returns the user when they're an Admin, otherwise
// redirects (to /login if logged out, to / if a non-admin).
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "Admin") redirect("/");
  return user;
}

// Admin check for API routes (can't redirect): returns the admin user or null.
export async function getAdminUser() {
  const user = await getCurrentUser();
  return user && user.role === "Admin" ? user : null;
}
