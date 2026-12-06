// Wipe ALL exam-module data for a clean slate (questions, options, exams,
// exam-questions, assignments, attempts, student answers).
//
// Does NOT touch users, auth, billing, or any non-exam data.
// Deletes in dependency order so no foreign key is orphaned.
//
// Usage:  node scripts/wipe-exam-data.mjs

import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();

try {
  const before = {
    answers: await p.examStudentAnswer.count(),
    attempts: await p.examAttempt.count(),
    assignments: await p.examAssignment.count(),
    examQuestions: await p.examQuestion.count(),
    exams: await p.exam.count(),
    options: await p.examOption.count(),
    questions: await p.examQuestionBank.count(),
  };

  // Order matters (children first).
  await p.examStudentAnswer.deleteMany({});
  await p.examAttempt.deleteMany({});
  await p.examAssignment.deleteMany({});
  await p.examQuestion.deleteMany({});
  await p.exam.deleteMany({});
  await p.examOption.deleteMany({});
  await p.examQuestionBank.deleteMany({});

  console.log("Wiped exam data. Removed:");
  console.table(before);
  console.log("All exam tables are now empty. Start from scratch.");
} finally {
  await p.$disconnect();
}
