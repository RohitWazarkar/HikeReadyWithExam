// POST /api/auth/admin-login — log in as an Admin.
// Same as regular login but additionally requires role === "Admin", so a
// normal learner can't gain admin access through the admin form.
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

  // Generic message: don't reveal whether the email exists or is an admin.
  const invalid = () =>
    Response.json({ error: "Invalid admin credentials." }, { status: 401 });

  if (!user || !user.passwordHash) return invalid();
  if (!verifyPassword(password, user.passwordHash)) return invalid();
  if (user.role !== "Admin") return invalid();

  await db.users.update(user.id, { lastLoginAt: new Date().toISOString() });
  await setSession(user.id);

  return Response.json({
    ok: true,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
