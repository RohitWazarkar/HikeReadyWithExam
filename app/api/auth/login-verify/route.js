// POST /api/auth/login-verify — verify a login code and start a session.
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

  const result = await verifyOtp(email, code, "login");
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });

  const user = await db.users.findUnique({ email });
  if (!user) return Response.json({ error: "Account not found." }, { status: 404 });

  await db.users.update(user.id, { lastLoginAt: new Date().toISOString() });
  await setSession(user.id);
  return Response.json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
}
