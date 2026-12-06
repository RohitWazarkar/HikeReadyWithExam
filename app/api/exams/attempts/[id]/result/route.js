// GET /api/exams/attempts/[id]/result — the student's result (respects the
// exam's results-release policy and answer-review setting).
import { getCurrentUser } from "@/lib/auth";
import { getStudentResult } from "@/lib/exam/db";

export async function GET(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  const data = await getStudentResult(id, user.id);
  if (!data) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(data);
}
