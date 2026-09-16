// -----------------------------------------------------------------------------
// Passwordless auth helpers (email OTP) — JSON-backed for now.
//
// Flow:
//   register  -> create an OTP row with the pending profile, email the code
//   verify    -> check code, create/activate the user, set a session cookie
//   login     -> create an OTP row for an existing user, email the code
//   login/verify -> check code, set a session cookie
//
// OTP codes are stored HASHED (sha256 + a server secret). Sessions are a signed
// cookie (HMAC) holding the user id.
// -----------------------------------------------------------------------------

import crypto from "crypto";
import { cookies } from "next/headers";
import { db } from "./db.js";

export const SESSION_COOKIE = "hikeready-session";
const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// Server secret for hashing/signing. Falls back to a dev value if unset (fine
// for local JSON; set AUTH_SECRET in production).
const SECRET = process.env.AUTH_SECRET || "hikeready-dev-secret-change-me";

// --- OTP -------------------------------------------------------------------
export function generateOtp() {
  // 6-digit numeric code.
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashOtp(email, code) {
  return crypto
    .createHmac("sha256", SECRET)
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

// Create (or replace) an OTP for an email. Returns the plain code (to email it).
export async function createOtp(email, purpose = "login", pending = null) {
  const normEmail = email.toLowerCase().trim();

  // Invalidate previous unconsumed OTPs for this email+purpose.
  const existing = await db.otps.findMany({ where: { email: normEmail } });
  for (const o of existing) {
    if (!o.consumed && o.purpose === purpose) {
      await db.otps.update(o.id, { consumed: true });
    }
  }

  const code = generateOtp();
  await db.otps.create({
    email: normEmail,
    codeHash: hashOtp(normEmail, code),
    purpose,
    expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
    attempts: 0,
    consumed: false,
    pendingJson: pending ? JSON.stringify(pending) : "",
  });

  return code;
}

// Verify an OTP. Returns { ok, otp?, error? }.
export async function verifyOtp(email, code, purpose = "login") {
  const normEmail = email.toLowerCase().trim();
  const rows = await db.otps.findMany({ where: { email: normEmail } });
  // Newest matching, unconsumed OTP for this purpose.
  const otp = rows
    .filter((o) => o.purpose === purpose && !o.consumed)
    .sort((a, b) => new Date(b.expiresAt) - new Date(a.expiresAt))[0];

  if (!otp) return { ok: false, error: "No active code. Please request a new one." };
  if (new Date(otp.expiresAt) < new Date()) {
    return { ok: false, error: "Code expired. Please request a new one." };
  }
  if ((otp.attempts ?? 0) >= MAX_ATTEMPTS) {
    return { ok: false, error: "Too many attempts. Request a new code." };
  }

  const matches = crypto.timingSafeEqual(
    Buffer.from(otp.codeHash),
    Buffer.from(hashOtp(normEmail, String(code)))
  );

  if (!matches) {
    await db.otps.update(otp.id, { attempts: (otp.attempts ?? 0) + 1 });
    return { ok: false, error: "Incorrect code. Try again." };
  }

  await db.otps.update(otp.id, { consumed: true });
  return { ok: true, otp };
}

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
