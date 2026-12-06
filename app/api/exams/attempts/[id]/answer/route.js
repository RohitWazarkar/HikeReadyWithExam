// POST /api/exams/attempts/[id]/answer — save one answer (upsert).
// Body: { examQuestionId, selectedOptionId?, markedForReview? }
import { getCurrentUser } from "@/lib/auth";
import { saveAnswer } from "@/lib/exam/db";

export async function POST(request, { params }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body?.examQuestionId)
    return Response.json({ error: "Missing question." }, { status: 400 });

  try {
    await saveAnswer(id, user.id, {
      examQuestionId: body.examQuestionId,
      selectedOptionId: body.selectedOptionId,
      markedForReview: body.markedForReview,
    });
    return Response.json({ ok: true });
  } catch (err) {
    return Response.json({ error: err?.message || "Save failed." }, { status: 400 });
  }
}
