// POST /api/admin/exam/questions/import — bulk-add questions from JSON (admin only).
//
// Body: either an array of questions, or { questions: [...] }.
//
// Each question accepts TWO option shapes:
//   A) explicit:  "options": [{ "text": "...", "isCorrect": true }, ...]
//   B) simple:    "options": ["opt a", "opt b", ...], "correct": "A"   (A/B/C/.. or 1-based index)
//
// Validates every row; creates the valid ones; returns a per-row summary so the
// admin sees exactly what imported and what failed. Never trusts correct-answer
// data without validation.
import { getAdminUser } from "@/lib/auth";
import { createQuestion } from "@/lib/exam/db";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

// Resolve a "correct" marker (letter like "A"/"b", or 1-based number) to a
// 0-based option index. Returns -1 if unresolvable.
function resolveCorrectIndex(correct, optionCount) {
  if (typeof correct === "number" && Number.isInteger(correct)) {
    return correct - 1; // 1-based -> 0-based
  }
  if (typeof correct === "string") {
    const s = correct.trim();
    if (/^\d+$/.test(s)) return parseInt(s, 10) - 1;
    if (/^[A-Za-z]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65; // A->0
  }
  return -1;
}

// Normalize one raw question object into { text, subject, topic, difficulty,
// explanation, options:[{text,isCorrect}] } or throw a descriptive Error.
function normalize(raw, idx) {
  const label = `Row ${idx + 1}`;
  if (!raw || typeof raw !== "object") throw new Error(`${label}: not an object.`);

  const text = (raw.text ?? raw.question ?? "").toString().trim();
  if (text.length < 3) throw new Error(`${label}: missing question text.`);

  const difficulty = DIFFICULTIES.includes(raw.difficulty) ? raw.difficulty : "Easy";
  const subject = (raw.subject ?? "").toString().trim() || undefined;
  const topic = (raw.topic ?? "").toString().trim() || undefined;
  const explanation = (raw.explanation ?? "").toString().trim() || undefined;

  if (!Array.isArray(raw.options) || raw.options.length < 2)
    throw new Error(`${label}: need at least 2 options.`);

  let options;
  const firstIsObject = typeof raw.options[0] === "object" && raw.options[0] !== null;

  if (firstIsObject) {
    // Shape A: [{ text, isCorrect }]
    options = raw.options
      .map((o) => ({ text: (o?.text ?? "").toString().trim(), isCorrect: !!o?.isCorrect }))
      .filter((o) => o.text.length > 0);
    if (options.length < 2) throw new Error(`${label}: need at least 2 non-empty options.`);
    const correctCount = options.filter((o) => o.isCorrect).length;
    if (correctCount !== 1)
      throw new Error(`${label}: exactly one option must have isCorrect:true (found ${correctCount}).`);
  } else {
    // Shape B: ["a","b",...] + correct: "A" | 1
    const texts = raw.options.map((o) => (o ?? "").toString().trim()).filter((t) => t.length > 0);
    if (texts.length < 2) throw new Error(`${label}: need at least 2 non-empty options.`);
    const ci = resolveCorrectIndex(raw.correct, texts.length);
    if (ci < 0 || ci >= texts.length)
      throw new Error(`${label}: "correct" must point to one of the options (e.g. "A" or 1).`);
    options = texts.map((t, i) => ({ text: t, isCorrect: i === ci }));
  }

  return { text, subject, topic, difficulty, explanation, options };
}

export async function POST(request) {
  const admin = await getAdminUser();
  if (!admin) return Response.json({ error: "Forbidden" }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const list = Array.isArray(body) ? body : Array.isArray(body?.questions) ? body.questions : null;
  if (!list) {
    return Response.json(
      { error: "Expected a JSON array of questions (or { questions: [...] })." },
      { status: 400 }
    );
  }
  if (list.length === 0) return Response.json({ error: "No questions to import." }, { status: 400 });
  if (list.length > 500)
    return Response.json({ error: "Too many at once (max 500)." }, { status: 400 });

  const errors = [];
  let created = 0;
  const createdIds = []; // ids of questions created in THIS import

  for (let i = 0; i < list.length; i++) {
    let normalized;
    try {
      normalized = normalize(list[i], i);
    } catch (err) {
      errors.push(err.message);
      continue;
    }
    try {
      const q = await createQuestion({ ...normalized, createdBy: admin.id });
      created += 1;
      if (q?.id) createdIds.push(q.id);
    } catch (err) {
      errors.push(`Row ${i + 1}: save failed — ${err?.message || "unknown error"}`);
    }
  }

  return Response.json({
    ok: true,
    total: list.length,
    created,
    failed: errors.length,
    errors,
    createdIds,
  });
}
