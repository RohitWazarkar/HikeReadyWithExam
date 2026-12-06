// GET /api/admin/exam/users — list users that can be assigned to an exam.
import { getAdminUser } from "@/lib/auth";
import { listAssignableUsers } from "@/lib/exam/db";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  try {
    const users = await listAssignableUsers();
    return Response.json({ users });
  } catch (err) {
    return Response.json({ error: err?.message || "Failed." }, { status: 500 });
  }
}
