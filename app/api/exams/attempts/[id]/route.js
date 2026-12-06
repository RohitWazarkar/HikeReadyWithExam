// GET /api/exams/attempts/[id] — load the student's attempt (answer-safe:
// no correct answers). Used to render the exam and restore state on refresh.
import { getCurrentUser } from "@/lib/auth";
import { getAttemptForStudent } from "@/lib/exam/db";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  const data = await getAttemptForStudent(id, user.id);
  if (!data) return Response.json({ error: "Attempt not found" }, { status: 404 });
  return Response.json(data);
}
