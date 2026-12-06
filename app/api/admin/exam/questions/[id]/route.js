// Admin-only single question operations.
//   PATCH  /api/admin/exam/questions/[id]  -> edit fields / replace options
//   DELETE /api/admin/exam/questions/[id]  -> archive (soft delete)
import { getAdminUser } from "@/lib/auth";
import {
  getQuestion,
  updateQuestion,
  archiveQuestion,
  questionInUse,
  questionDeletable,
  deleteQuestionHard,
} from "@/lib/exam/db";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

export async function PATCH(request, { params }) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const existing = await getQuestion(id);
  if (!existing) return Response.json({ error: "Question not found" }, { status: 404 });

  const patch = {};
  if (body?.text !== undefined) {
    const t = body.text.toString().trim();
    if (t.length < 3) return Response.json({ error: "Enter the question text." }, { status: 400 });
    patch.text = t;
  }
  if (body?.subject !== undefined) patch.subject = body.subject.toString().trim();
  if (body?.topic !== undefined) patch.topic = body.topic.toString().trim();
  if (body?.difficulty !== undefined) {
    if (!DIFFICULTIES.includes(body.difficulty))
      return Response.json({ error: "Invalid difficulty." }, { status: 400 });
    patch.difficulty = body.difficulty;
  }
  if (body?.explanation !== undefined) patch.explanation = body.explanation.toString().trim();
  if (body?.status !== undefined) {
    if (!["Active", "Archived"].includes(body.status))
      return Response.json({ error: "Invalid status." }, { status: 400 });
    patch.status = body.status;
  }

  // Optional full replacement of options.
  if (Array.isArray(body?.options)) {
    // Guard: don't let option edits silently change results of exams that
    // already use this question.
    if (await questionInUse(id)) {
      return Response.json(
        { error: "This question is used in an exam. Options can't be changed; duplicate it instead." },
        { status: 409 }
      );
    }
    const cleanOptions = body.options
      .map((o) => ({ text: (o?.text || "").toString().trim(), isCorrect: !!o?.isCorrect }))
      .filter((o) => o.text.length > 0);
    if (cleanOptions.length < 2)
      return Response.json({ error: "Add at least 2 options." }, { status: 400 });
    if (cleanOptions.filter((o) => o.isCorrect).length !== 1)
      return Response.json({ error: "Mark exactly one option as correct." }, { status: 400 });
    patch.options = cleanOptions;
  }

  if (Object.keys(patch).length === 0)
    return Response.json({ error: "Nothing to update." }, { status: 400 });

  try {
    const question = await updateQuestion(id, patch);
    return Response.json({ ok: true, question });
  } catch (err) {
    return Response.json({ error: err?.message || "Update failed." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  const { id } = await params;
  const existing = await getQuestion(id);
  if (!existing) return Response.json({ error: "Question not found" }, { status: 404 });

  // ?hard=1  -> permanent delete, but only once any exams using it are finished.
  // ?force=1 -> permanent delete regardless (also removes exam links/answers).
  const { searchParams } = new URL(request.url);
  const hard = searchParams.get("hard") === "1";
  const force = searchParams.get("force") === "1";

  try {
    if (force) {
      await deleteQuestionHard(id);
      return Response.json({ ok: true, deleted: "forced" });
    }
    if (hard) {
      const { deletable, reason } = await questionDeletable(id);
      if (!deletable) {
        return Response.json({ error: reason || "Can't delete yet." }, { status: 409 });
      }
      await deleteQuestionHard(id);
      return Response.json({ ok: true, deleted: "hard" });
    }
    // Default: soft-delete (archive).
    await archiveQuestion(id);
    return Response.json({ ok: true, deleted: "archived" });
  } catch (err) {
    return Response.json({ error: err?.message || "Delete failed." }, { status: 500 });
  }
}
