// Excel helpers for the exam question import (SERVER-ONLY).
//
// SECURITY NOTE: the `xlsx` (SheetJS) package has known advisories that only
// matter for UNTRUSTED input. Here, only authenticated admins upload files, and
// we parse into plain row arrays (never merging raw objects), which avoids the
// prototype-pollution vector. Keep this import admin-guarded.

import * as XLSX from "xlsx";

// The columns we expect in an uploaded question sheet.
export const TEMPLATE_COLUMNS = [
  "question_text",
  "option_a",
  "option_b",
  "option_c",
  "option_d",
  "correct_option", // A | B | C | D  (or 1..4)
  "explanation",
  "subject",
  "topic",
  "difficulty", // Easy | Medium | Hard
  "marks",
  "time_seconds",
];

// Build a sample .xlsx workbook (returns a Node Buffer) for download.
export function buildTemplateBuffer() {
  const sample = [
    {
      question_text: "What does ICD stand for?",
      option_a: "International Classification of Diseases",
      option_b: "International Coding Department",
      option_c: "Indian Classification of Diagnosis",
      option_d: "Internal Clinical Documentation",
      correct_option: "A",
      explanation: "ICD = International Classification of Diseases.",
      subject: "Medical Coding",
      topic: "Fundamentals",
      difficulty: "Easy",
      marks: 2,
      time_seconds: 10,
    },
    {
      question_text: "Which code set reports procedures?",
      option_a: "ICD-10-CM",
      option_b: "CPT",
      option_c: "HCPCS",
      option_d: "SNOMED",
      correct_option: "B",
      explanation: "CPT reports procedures/services.",
      subject: "Medical Coding",
      topic: "CPT",
      difficulty: "Medium",
      marks: 2,
      time_seconds: 15,
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample, { header: TEMPLATE_COLUMNS });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Questions");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
}

// Letter/number -> 0-based index. "A"/"a"->0, "1"->0. -1 if unresolvable.
function correctIndex(v) {
  if (v === undefined || v === null) return -1;
  const s = String(v).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10) - 1;
  if (/^[A-Za-z]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65;
  return -1;
}

// Parse an uploaded .xlsx buffer into the SAME normalized question shape the
// JSON importer produces: [{ text, subject, topic, difficulty, explanation,
// marks, timeSeconds, options:[{text,isCorrect}] }], plus per-row errors.
export function parseQuestionsWorkbook(buffer) {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { questions: [], errors: ["No sheet found in the file."] };

  // defval:"" => consistent strings; raw:false => formatted values.
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "", raw: false });

  const questions = [];
  const errors = [];
  const DIFFS = ["Easy", "Medium", "Hard"];

  rows.forEach((row, i) => {
    const label = `Row ${i + 2}`; // +2: header is row 1
    const text = String(row.question_text ?? "").trim();
    if (!text) return; // skip fully blank rows silently
    if (text.length < 3) {
      errors.push(`${label}: question text too short.`);
      return;
    }

    const optTexts = [row.option_a, row.option_b, row.option_c, row.option_d]
      .map((o) => String(o ?? "").trim())
      .filter((o) => o.length > 0);
    if (optTexts.length < 2) {
      errors.push(`${label}: need at least 2 options.`);
      return;
    }

    const ci = correctIndex(row.correct_option);
    if (ci < 0 || ci >= optTexts.length) {
      errors.push(`${label}: correct_option must be A/B/C/D (or 1-4) pointing to a filled option.`);
      return;
    }

    const difficulty = DIFFS.includes(String(row.difficulty).trim()) ? String(row.difficulty).trim() : "Easy";
    const marks = Number(row.marks) > 0 ? Number(row.marks) : 1;
    const timeSeconds = Number(row.time_seconds) > 0 ? Number(row.time_seconds) : 0;

    questions.push({
      text,
      subject: String(row.subject ?? "").trim() || undefined,
      topic: String(row.topic ?? "").trim() || undefined,
      difficulty,
      explanation: String(row.explanation ?? "").trim() || undefined,
      marks,
      timeSeconds,
      options: optTexts.map((t, idx) => ({ text: t, isCorrect: idx === ci })),
    });
  });

  return { questions, errors };
}
