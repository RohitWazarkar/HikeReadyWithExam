// POST /api/auth/login-request — email a login code to an existing user.
import { db } from "@/lib/db";
import { createOtp } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/email";

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = (body?.email || "").toString().trim().toLowerCase();
  if (!isEmail(email)) return Response.json({ error: "Enter a valid email." }, { status: 400 });

  const user = await db.users.findUnique({ email });
  if (!user || !user.emailVerified) {
    // Don't reveal whether an account exists — but here we guide new users.
    return Response.json({ error: "No account found. Please sign up first." }, { status: 404 });
  }

  const code = await createOtp(email, "login");
  const result = await sendOtpEmail(email, code, "login");

  return Response.json({
    ok: true,
    emailSent: result.sent,
    devCode: result.devCode ?? null,
  });
}
