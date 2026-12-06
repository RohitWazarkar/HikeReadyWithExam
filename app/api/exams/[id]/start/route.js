// POST /api/exams/[id]/start — start (or resume) the student's attempt.
import { getCurrentUser } from "@/lib/auth";
import { startOrResumeAttempt } from "@/lib/exam/db";

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  try {
    const attempt = await startOrResumeAttempt(id, user.id);
    return Response.json({ ok: true, attemptId: attempt.id });
  } catch (err) {
    return Response.json({ error: err?.message || "Couldn't start." }, { status: 400 });
  }
}
