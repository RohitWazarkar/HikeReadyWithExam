// POST /api/auth/register — create the user directly in the database (no OTP,
// no email verification) and start a session. All profile info is saved on
// create, and the user is immediately logged in.
import { db, enums, DbError } from "@/lib/db";
import { setSession, hashPassword } from "@/lib/auth";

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
  const password = (body?.password || "").toString();

  if (name.length < 2) return Response.json({ error: "Enter your full name." }, { status: 400 });
  if (!isEmail(email)) return Response.json({ error: "Enter a valid email." }, { status: 400 });
  if (password.length < 6)
    return Response.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  if (!body?.agreedToTerms)
    return Response.json({ error: "Please accept the terms to continue." }, { status: 400 });

  // Email already registered -> block (don't silently log in / overwrite).
  const existing = await db.users.findUnique({ email });
  if (existing) {
    return Response.json(
      { error: "An account with this email already exists. Please log in." },
      { status: 409 }
    );
  }

  // Build the profile (only whitelisted fields).
  const profile = {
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
    // No email step — mark verified so the login flow treats the account as active.
    emailVerified: true,
    role: "Learner",
    lastLoginAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };
  // Drop undefined values so the schema validator doesn't complain.
  Object.keys(profile).forEach((k) => profile[k] === undefined && delete profile[k]);

  try {
    const user = await db.users.create(profile);

    await setSession(user.id);
    return Response.json(
      { ok: true, user: { id: user.id, name: user.name, email: user.email } },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DbError) {
      return Response.json({ error: err.message, code: err.code }, { status: 400 });
    }
    throw err;
  }
}
