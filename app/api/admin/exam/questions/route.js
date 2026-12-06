// Admin-only exam question-bank API.
//   GET  /api/admin/exam/questions         -> list (filters: subject, topic, difficulty, status, q)
//   POST /api/admin/exam/questions         -> create a question with options
//
// Admin-guarded (getAdminUser -> 403). Exam data lives in Postgres via Prisma.
import { getAdminUser } from "@/lib/auth";
import { createQuestion, listQuestions } from "@/lib/exam/db";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

export async function GET(request) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const filters = {
    subject: searchParams.get("subject") || undefined,
    topic: searchParams.get("topic") || undefined,
    difficulty: searchParams.get("difficulty") || undefined,
    status: searchParams.get("status") || undefined,
    q: searchParams.get("q") || undefined,
  };

  try {
    const questions = await listQuestions(filters);
    return Response.json({ questions });
  } catch (err) {
    return Response.json({ error: err?.message || "Query failed." }, { status: 500 });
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

  const text = (body?.text || "").toString().trim();
  const difficulty = DIFFICULTIES.includes(body?.difficulty) ? body.difficulty : "Easy";
  const options = Array.isArray(body?.options) ? body.options : [];

  // Validation: question text + at least 2 options + exactly one correct.
  if (text.length < 3)
    return Response.json({ error: "Enter the question text." }, { status: 400 });

  const cleanOptions = options
    .map((o) => ({ text: (o?.text || "").toString().trim(), isCorrect: !!o?.isCorrect }))
    .filter((o) => o.text.length > 0);

  if (cleanOptions.length < 2)
    return Response.json({ error: "Add at least 2 options." }, { status: 400 });

  const correctCount = cleanOptions.filter((o) => o.isCorrect).length;
  if (correctCount !== 1)
    return Response.json({ error: "Mark exactly one option as correct." }, { status: 400 });

  try {
    const question = await createQuestion({
      text,
      subject: (body?.subject || "").toString().trim() || undefined,
      topic: (body?.topic || "").toString().trim() || undefined,
      difficulty,
      explanation: (body?.explanation || "").toString().trim() || undefined,
      createdBy: admin.id,
      options: cleanOptions,
    });
    return Response.json({ ok: true, question }, { status: 201 });
  } catch (err) {
    return Response.json({ error: err?.message || "Create failed." }, { status: 500 });
  }
}
