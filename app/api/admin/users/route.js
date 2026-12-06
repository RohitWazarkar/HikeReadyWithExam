// GET /api/admin/users — list all users (admin only). Strips passwordHash.
import { db } from "@/lib/db";
import { getAdminUser } from "@/lib/auth";

// Remove sensitive fields before sending to the client.
function safeUser({ passwordHash, ...rest }) {
  void passwordHash;
  return rest;
}

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const users = await db.users.findMany();
  const sorted = [...users].sort((a, b) =>
    String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
  );
  return Response.json({ users: sorted.map(safeUser) });
}
