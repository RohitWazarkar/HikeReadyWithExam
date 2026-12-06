// POST /api/admin/exam/questions/import-excel — bulk-add questions from an
// uploaded .xlsx file (admin only). Multipart form-data with field "file".
//
// Parses the workbook into the normalized question shape, then creates each
// valid row in the question bank. Returns a per-row summary like the JSON
// importer. Admin-only (trusted input) — see lib/exam/xlsx.js security note.
import { getAdminUser } from "@/lib/auth";
import { createQuestion } from "@/lib/exam/db";
import { parseQuestionsWorkbook } from "@/lib/exam/xlsx";

export const runtime = "nodejs";

export async function POST(request) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  let file;
  try {
    const form = await request.formData();
    file = form.get("file");
  } catch {
    return Response.json({ error: "Expected a file upload." }, { status: 400 });
  }

  if (!file || typeof file.arrayBuffer !== "function") {
    return Response.json({ error: "No file provided." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let parsed;
  try {
    parsed = parseQuestionsWorkbook(buffer);
  } catch (err) {
    return Response.json(
      { error: `Couldn't read the Excel file: ${err?.message || "invalid format"}` },
      { status: 400 }
    );
  }

  const { questions, errors } = parsed;
  if (questions.length === 0) {
    return Response.json(
      { ok: true, total: 0, created: 0, failed: errors.length, errors: errors.length ? errors : ["No valid question rows found."] },
      { status: 200 }
    );
  }
  if (questions.length > 500)
    return Response.json({ error: "Too many rows at once (max 500)." }, { status: 400 });

  let created = 0;
  const saveErrors = [...errors];
  const createdIds = []; // ids of questions created in THIS import

  for (let i = 0; i < questions.length; i++) {
    try {
      const q = await createQuestion({ ...questions[i], createdBy: admin.id });
      created += 1;
      if (q?.id) createdIds.push(q.id);
    } catch (err) {
      saveErrors.push(`Question "${questions[i].text.slice(0, 40)}…": save failed — ${err?.message || "error"}`);
    }
  }

  return Response.json({
    ok: true,
    total: questions.length + errors.length,
    created,
    failed: saveErrors.length,
    errors: saveErrors,
    createdIds,
  });
}
