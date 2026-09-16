// POST /api/auth/verify-otp — verify a registration code, create the user
// (from the pending profile stored on the OTP), and start a session.
import { db } from "@/lib/db";
import { verifyOtp, setSession } from "@/lib/auth";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = (body?.email || "").toString().trim().toLowerCase();
  const code = (body?.code || "").toString().trim();
  if (!email || !code) return Response.json({ error: "Missing email or code." }, { status: 400 });

  const result = await verifyOtp(email, code, "register");
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  // Create (or update) the user from the pending profile.
  let pending = {};
  try {
    pending = JSON.parse(result.otp.pendingJson || "{}");
  } catch {
    pending = {};
  }

  let user = await db.users.findUnique({ email });
  const data = {
    ...pending,
    email,
    emailVerified: true,
    role: "Learner",
    lastLoginAt: new Date().toISOString(),
  };
  // Drop undefined values so the schema validator doesn't complain.
  Object.keys(data).forEach((k) => data[k] === undefined && delete data[k]);

  if (user) {
    user = await db.users.update(user.id, data);
  } else {
    user = await db.users.create(data);
  }

  await setSession(user.id);
  return Response.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
