// POST /api/auth/register — start registration: validate, create an OTP that
// carries the pending profile, and email the code. User is created on verify.
import { db, enums } from "@/lib/db";
import { createOtp } from "@/lib/auth";
import { sendOtpEmail } from "@/lib/email";

const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s || "");
const inEnum = (list, v) => (list.includes(v) ? v : undefined);

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = (body?.name || "").toString().trim();
  const email = (body?.email || "").toString().trim().toLowerCase();

  if (name.length < 2) return Response.json({ error: "Enter your full name." }, { status: 400 });
  if (!isEmail(email)) return Response.json({ error: "Enter a valid email." }, { status: 400 });
  if (!body?.agreedToTerms)
    return Response.json({ error: "Please accept the terms to continue." }, { status: 400 });

  // Already registered?
  const existing = await db.users.findUnique({ email });
  if (existing?.emailVerified) {
    return Response.json({ error: "This email is already registered. Please log in." }, { status: 409 });
  }

  // Build the pending profile (only whitelisted fields).
  const pending = {
    name,
    email,
    gender: inEnum(enums.Gender, body?.gender),
    qualification: inEnum(enums.Qualification, body?.qualification),
    institute: (body?.institute || "").toString().trim() || undefined,
    fieldOfStudy: (body?.fieldOfStudy || "").toString().trim() || undefined,
    graduationYear: Number.isInteger(body?.graduationYear) ? body.graduationYear : undefined,
    currentStatus: inEnum(enums.CurrentStatus, body?.currentStatus),
    experienceLevel: inEnum(enums.ExperienceLevel, body?.experienceLevel) || "Beginner",
    city: (body?.city || "").toString().trim() || undefined,
    state: (body?.state || "").toString().trim() || undefined,
    country: (body?.country || "").toString().trim() || undefined,
    domain: (body?.domain || "").toString().trim() || undefined,
    subjects: Array.isArray(body?.subjects) ? body.subjects.map(String) : [],
    interests: Array.isArray(body?.interests) ? body.interests.map(String) : [],
    heardFrom: (body?.heardFrom || "").toString().trim() || undefined,
    agreedToTerms: true,
    marketingOptIn: !!body?.marketingOptIn,
  };

  const code = await createOtp(email, "register", pending);
  const result = await sendOtpEmail(email, code, "register");

  return Response.json({
    ok: true,
    emailSent: result.sent,
    // Dev fallback: only present when email couldn't send (blocked network / no key).
    devCode: result.devCode ?? null,
  });
}
