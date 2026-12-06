// POST /api/exams/attempts/[id]/submit — submit + server-grade (idempotent).
import { getCurrentUser } from "@/lib/auth";
import { submitAttempt } from "@/lib/exam/db";

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  try {
    await submitAttempt(id, user.id);
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || "Submit failed." }, { status: 400 });
  }
}
