// Admin-only exam APIs.
//   GET  /api/admin/exam/exams  -> list exams (overview)
//   POST /api/admin/exam/exams  -> create an exam from selected questions +
//                                   assigned students + schedule ("Set Exam")
import { getAdminUser } from "@/lib/auth";
import { createExam, listExams } from "@/lib/exam/db";

export async function GET() {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });
  try {
    const exams = await listExams();
    return Response.json({ exams });
  } catch (err) {
    return Response.json({ error: err?.message || "Failed." }, { status: 500 });
  }
}

export async function POST(request) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const title = (body?.title || "").toString().trim();
  if (title.length < 3)
    return Response.json({ error: "Enter an exam title." }, { status: 400 });

  // Selected questions: [{ questionId, marks, timeSeconds }]
  const questions = Array.isArray(body?.questions)
    ? body.questions
        .filter((q) => q && q.questionId)
        .map((q) => ({
          questionId: String(q.questionId),
          marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
          timeSeconds: Number(q.timeSeconds) || 0,
          negativeMarks: Number(q.negativeMarks) || 0,
        }))
    : [];

  if (questions.length === 0)
    return Response.json({ error: "Select at least one question." }, { status: 400 });

  const studentIds = Array.isArray(body?.studentIds)
    ? body.studentIds.map(String).filter(Boolean)
    : [];

  // Schedule + settings (all optional; duration derives from per-question time
  // if not provided).
  const payload = {
    title,
    description: (body?.description || "").toString().trim() || undefined,
    instructions: (body?.instructions || "").toString().trim() || undefined,
    durationMinutes: body?.durationMinutes,
    passingMarks: body?.passingMarks,
    negativeMarking: !!body?.negativeMarking,
    startAt: body?.startAt || undefined,
    endAt: body?.endAt || undefined,
    maxAttempts: body?.maxAttempts,
    resultsReleaseMode: ["AfterSubmit", "AfterEnd", "Manual"].includes(body?.resultsReleaseMode)
      ? body.resultsReleaseMode
      : "AfterSubmit",
    answerReviewEnabled: body?.answerReviewEnabled !== false,
    status: body?.status === "Draft" ? "Draft" : "Published",
    createdBy: admin.id,
    questions,
    studentIds,
  };

  // Validate schedule ordering if both provided.
  if (payload.startAt && payload.endAt && new Date(payload.endAt) <= new Date(payload.startAt)) {
    return Response.json({ error: "End time must be after start time." }, { status: 400 });
  }

  try {
    const exam = await createExam(payload);
    return Response.json({ ok: true, exam }, { status: 201 });
  } catch (err) {
    return Response.json({ error: err?.message || "Create failed." }, { status: 500 });
  }
}
