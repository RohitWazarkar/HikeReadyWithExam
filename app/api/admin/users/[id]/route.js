// PATCH /api/admin/users/[id] — edit a user (admin only).
// Accepts a whitelist of editable fields. An optional `password` resets the
// user's password (hashed server-side). passwordHash is never returned.
import { db, enums, DbError } from "@/lib/db";
import { getAdminUser, hashPassword } from "@/lib/auth";

function safeUser(u) {
  if (!u) return u;
  const { passwordHash, ...rest } = u;
  void passwordHash;
  return rest;
}

const str = (v) => (typeof v === "string" ? v.trim() : undefined);
const inEnum = (list, v) => (list.includes(v) ? v : undefined);

export async function PATCH(request, { params }) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const target = await db.users.findById(id);
  if (!target) return Response.json({ error: "User not found" }, { status: 404 });

  // Build a patch from only the whitelisted, provided fields.
  const patch = {};
  const has = (k) => Object.prototype.hasOwnProperty.call(body, k);

  if (has("name")) {
    const name = str(body.name);
    if (!name || name.length < 2)
      return Response.json({ error: "Name must be at least 2 characters." }, { status: 400 });
    patch.name = name;
  }
  if (has("email")) {
    const email = str(body.email)?.toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return Response.json({ error: "Enter a valid email." }, { status: 400 });
    patch.email = email;
  }
  if (has("role")) {
    const role = inEnum(enums.UserRole, body.role);
    if (!role) return Response.json({ error: "Invalid role." }, { status: 400 });
    patch.role = role;
  }
  if (has("domain")) patch.domain = str(body.domain) || undefined;
  if (has("experienceLevel")) {
    const v = inEnum(enums.ExperienceLevel, body.experienceLevel);
    if (v) patch.experienceLevel = v;
  }
  if (has("currentStatus")) {
    const v = inEnum(enums.CurrentStatus, body.currentStatus);
    if (v) patch.currentStatus = v;
  }
  if (has("institute")) patch.institute = str(body.institute) || undefined;
  if (has("fieldOfStudy")) patch.fieldOfStudy = str(body.fieldOfStudy) || undefined;
  if (has("city")) patch.city = str(body.city) || undefined;
  if (has("state")) patch.state = str(body.state) || undefined;
  if (has("country")) patch.country = str(body.country) || undefined;
  if (has("subjects") && Array.isArray(body.subjects))
    patch.subjects = body.subjects.map(String);
  if (has("interests") && Array.isArray(body.interests))
    patch.interests = body.interests.map(String);
  if (has("marketingOptIn")) patch.marketingOptIn = !!body.marketingOptIn;
  if (has("emailVerified")) patch.emailVerified = !!body.emailVerified;

  // Optional password reset.
  if (has("password") && str(body.password)) {
    if (String(body.password).length < 6)
      return Response.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    patch.passwordHash = hashPassword(String(body.password));
  }

  if (Object.keys(patch).length === 0) {
    return Response.json({ error: "Nothing to update." }, { status: 400 });
  }

  try {
    const updated = await db.users.update(id, patch);
    if (!updated) return Response.json({ error: "User not found" }, { status: 404 });
    return Response.json({ ok: true, user: safeUser(updated) });
  } catch (err) {
    if (err instanceof DbError) {
      return Response.json({ error: err.message, code: err.code }, { status: 400 });
    }
    throw err;
  }
}
