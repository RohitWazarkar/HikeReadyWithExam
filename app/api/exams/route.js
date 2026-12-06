// GET /api/exams — the exams assigned to the logged-in student.
import { getCurrentUser } from "@/lib/auth";
import { listStudentExams } from "@/lib/exam/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });
  try {
    const exams = await listStudentExams(user.id);
    return Response.json({ exams });
  } catch (err) {
    return Response.json({ error: err?.message || "Failed." }, { status: 500 });
  }
}
