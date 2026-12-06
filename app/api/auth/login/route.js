// POST /api/auth/login — log in with email + password.
// Verifies the password against the stored salted hash, then starts a session.
import { db } from "@/lib/db";
import { setSession, verifyPassword } from "@/lib/auth";

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = (body?.email || "").toString().trim().toLowerCase();
  const password = (body?.password || "").toString();

  if (!isEmail(email)) return Response.json({ error: "Enter a valid email." }, { status: 400 });
  if (!password) return Response.json({ error: "Enter your password." }, { status: 400 });

  const user = await db.users.findUnique({ email });

  // Same generic message whether the email is unknown or the password is wrong,
  // so we don't reveal which emails are registered.
  const invalid = () =>
    Response.json({ error: "Invalid email or password." }, { status: 401 });

  if (!user) return invalid();

  // Accounts created before passwords existed won't have a hash — they must
  // reset/re-register. Treat as invalid credentials.
  if (!user.passwordHash) return invalid();

  if (!verifyPassword(password, user.passwordHash)) return invalid();

  await db.users.update(user.id, { lastLoginAt: new Date().toISOString() });
  await setSession(user.id);

  return Response.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email },
  });
}
