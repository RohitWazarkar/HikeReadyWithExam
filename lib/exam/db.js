// -----------------------------------------------------------------------------
// Exam module data-access layer (SERVER-ONLY).
//
// Wraps Prisma for the online-examination tables. Kept separate from the
// JSON-backed lib/db.js on purpose: exam data lives in Postgres (it needs real
// transactions, unique constraints, and a server-authoritative timer), while
// the site's content/users stay on JSON. Nothing here touches those.
//
// SECURITY: `isCorrect` on options and correct-answer data must NEVER be sent
// to students. Use the `*ForStudent` readers for anything a student can see,
// and the full readers only in server-side grading / admin reporting.
// -----------------------------------------------------------------------------

import { prisma } from "../prisma.js";

// --- Question bank ----------------------------------------------------------

// Create a question with its options. `options` = [{ text, isCorrect }], the
// first correct one wins. Returns the created question (admin view, includes
// isCorrect).
export async function createQuestion({
  text,
  subject,
  topic,
  difficulty = "Easy",
  explanation,
  createdBy,
  options,
}) {
  return prisma.examQuestionBank.create({
    data: {
      text,
      subject: subject || null,
      topic: topic || null,
      difficulty,
      explanation: explanation || null,
      createdBy,
      options: {
        create: options.map((o, i) => ({
          text: o.text,
          order: i + 1,
          isCorrect: !!o.isCorrect,
        })),
      },
    },
    include: { options: { orderBy: { order: "asc" } } },
  });
}

// List questions (admin view — includes options with isCorrect). Supports
// optional filters: subject, topic, difficulty, status, and a text search.
export async function listQuestions({ subject, topic, difficulty, status, q } = {}) {
  const where = {};
  if (subject) where.subject = subject;
  if (topic) where.topic = topic;
  if (difficulty) where.difficulty = difficulty;
  if (status) where.status = status;
  if (q) where.text = { contains: q, mode: "insensitive" };

  return prisma.examQuestionBank.findMany({
    where,
    include: { options: { orderBy: { order: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
}

// A single question (admin view).
export async function getQuestion(id) {
  return prisma.examQuestionBank.findUnique({
    where: { id },
    include: { options: { orderBy: { order: "asc" } } },
  });
}

// Update question fields and (optionally) replace its options wholesale.
// Replacing options is only safe for questions NOT yet used in a published
// exam; the API layer enforces that guard.
export async function updateQuestion(id, { text, subject, topic, difficulty, explanation, status, options }) {
  const data = {};
  if (text !== undefined) data.text = text;
  if (subject !== undefined) data.subject = subject || null;
  if (topic !== undefined) data.topic = topic || null;
  if (difficulty !== undefined) data.difficulty = difficulty;
  if (explanation !== undefined) data.explanation = explanation || null;
  if (status !== undefined) data.status = status;

  if (Array.isArray(options)) {
    // Replace options atomically.
    return prisma.$transaction(async (tx) => {
      await tx.examOption.deleteMany({ where: { questionId: id } });
      return tx.examQuestionBank.update({
        where: { id },
        data: {
          ...data,
          options: {
            create: options.map((o, i) => ({
              text: o.text,
              order: i + 1,
              isCorrect: !!o.isCorrect,
            })),
          },
        },
        include: { options: { orderBy: { order: "asc" } } },
      });
    });
  }

  return prisma.examQuestionBank.update({
    where: { id },
    data,
    include: { options: { orderBy: { order: "asc" } } },
  });
}

// Archive (soft-delete) a question so it stays referenced by any historical
// exams but no longer shows in the active bank.
export async function archiveQuestion(id) {
  return prisma.examQuestionBank.update({
    where: { id },
    data: { status: "Archived" },
  });
}

// Is this bank question used by any exam? (Used to guard destructive edits.)
export async function questionInUse(id) {
  const count = await prisma.examQuestion.count({ where: { questionId: id } });
  return count > 0;
}

// --- Answer-safe shaping ----------------------------------------------------

// Strip correct-answer data from a question for student-facing responses.
export function toStudentQuestion(q) {
  if (!q) return q;
  return {
    id: q.id,
    text: q.text,
    subject: q.subject,
    topic: q.topic,
    difficulty: q.difficulty,
    options: (q.options || []).map((o) => ({
      id: o.id,
      text: o.text,
      order: o.order,
      // isCorrect intentionally omitted
    })),
  };
}

// --- Exams: creation + assignment ------------------------------------------

import { db as jsonStore } from "../db.js";

// Users available to assign (from the JSON user store). Returns a lightweight
// list; excludes admins by default is NOT applied — admins can be assigned too
// if desired, but typically you assign Learners/Pro. We return everyone with an
// email and let the UI decide.
export async function listAssignableUsers() {
  const users = await jsonStore.users.findMany();
  return users
    .filter((u) => u.email)
    .map((u) => ({
      id: u.id,
      name: u.name || u.email,
      email: u.email,
      role: u.role || "Learner",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Create an exam from selected bank questions + schedule, and (optionally)
// assign students by id. `questions` = [{ questionId, marks, timeSeconds }].
// Total duration defaults to the sum of per-question time (minutes, rounded up)
// unless an explicit durationMinutes is given. Runs in a transaction so the
// exam, its questions, and assignments all succeed or fail together.
export async function createExam({
  title,
  description,
  instructions,
  durationMinutes,
  passingMarks = 0,
  negativeMarking = false,
  startAt,
  endAt,
  maxAttempts = 1,
  resultsReleaseMode = "AfterSubmit",
  answerReviewEnabled = true,
  status = "Published",
  createdBy,
  questions,
  studentIds = [],
}) {
  // Derive duration from per-question time if not explicitly set.
  const totalSeconds = questions.reduce((s, q) => s + (Number(q.timeSeconds) || 0), 0);
  const derivedMinutes = totalSeconds > 0 ? Math.ceil(totalSeconds / 60) : 0;
  const duration = Number(durationMinutes) > 0 ? Number(durationMinutes) : derivedMinutes || 30;

  return prisma.$transaction(async (tx) => {
    const exam = await tx.exam.create({
      data: {
        title,
        description: description || null,
        instructions: instructions || null,
        durationMinutes: duration,
        passingMarks: Number(passingMarks) || 0,
        negativeMarking: !!negativeMarking,
        startAt: startAt ? new Date(startAt) : null,
        endAt: endAt ? new Date(endAt) : null,
        maxAttempts: Number(maxAttempts) || 1,
        resultsReleaseMode,
        answerReviewEnabled: !!answerReviewEnabled,
        status,
        createdBy,
        questions: {
          create: questions.map((q, i) => ({
            questionId: q.questionId,
            marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
            negativeMarks: Number(q.negativeMarks) || 0,
            timeSeconds: Number(q.timeSeconds) || 0,
            order: i + 1,
          })),
        },
      },
    });

    if (studentIds.length > 0) {
      // De-dupe and create assignment rows (unique [examId, studentId]).
      const unique = Array.from(new Set(studentIds));
      await tx.examAssignment.createMany({
        data: unique.map((studentId) => ({ examId: exam.id, studentId })),
        skipDuplicates: true,
      });
    }

    return exam;
  });
}

// List exams (admin overview) with counts.
export async function listExams() {
  const exams = await prisma.exam.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { questions: true, assignments: true, attempts: true } },
    },
  });
  return exams;
}

// ===========================================================================
// STUDENT-FACING exam engine
// ===========================================================================
// SECURITY INVARIANTS:
//  - correct answers (isCorrect) are NEVER returned to students
//  - the deadline is server-stamped at start and re-checked on every save/submit
//  - submission grading is idempotent (repeat requests -> one result)
//  - a student can only touch an exam they're assigned to, and only their own attempt

const nowIso = () => new Date().toISOString();

// Compute a student-facing status for an exam given its schedule + the
// student's attempt. Returned to the exam list so the UI shows the right button.
function computeStatus(exam, attempt) {
  const now = Date.now();
  const start = exam.startAt ? new Date(exam.startAt).getTime() : null;
  const end = exam.endAt ? new Date(exam.endAt).getTime() : null;

  if (attempt?.status === "Submitted") return "Submitted";
  if (attempt?.status === "InProgress") {
    // Expired if past the attempt deadline.
    if (new Date(attempt.deadlineAt).getTime() <= now) return "Expired";
    return "InProgress";
  }
  if (exam.status !== "Published") return "Unavailable";
  if (start && now < start) return "Upcoming";
  if (end && now > end) return "Expired";
  return "Available";
}

// List exams assigned to this student, each with computed status + light meta.
export async function listStudentExams(studentId) {
  const assignments = await prisma.examAssignment.findMany({
    where: { studentId },
    include: {
      exam: {
        include: { _count: { select: { questions: true } } },
      },
    },
    orderBy: { assignedAt: "desc" },
  });

  // Latest attempt per exam for this student.
  const examIds = assignments.map((a) => a.examId);
  const attempts = examIds.length
    ? await prisma.examAttempt.findMany({
        where: { studentId, examId: { in: examIds } },
        orderBy: { startedAt: "desc" },
      })
    : [];
  const latestByExam = {};
  for (const at of attempts) if (!latestByExam[at.examId]) latestByExam[at.examId] = at;

  return assignments.map((a) => {
    const exam = a.exam;
    const attempt = latestByExam[exam.id] || null;
    return {
      examId: exam.id,
      title: exam.title,
      description: exam.description,
      durationMinutes: exam.durationMinutes,
      questionCount: exam._count.questions,
      startAt: exam.startAt,
      endAt: exam.endAt,
      resultsReleaseMode: exam.resultsReleaseMode,
      status: computeStatus(exam, attempt),
      attemptId: attempt?.id || null,
    };
  });
}

// Whether a student is assigned to an exam.
async function assertAssigned(examId, studentId) {
  const a = await prisma.examAssignment.findUnique({
    where: { examId_studentId: { examId, studentId } },
  });
  if (!a) throw new Error("You are not assigned to this exam.");
  return a;
}

// Start a new attempt or resume an in-progress one. Server stamps the deadline.
// Enforces: assignment, schedule window, exam Published, max attempts.
export async function startOrResumeAttempt(examId, studentId) {
  await assertAssigned(examId, studentId);

  const exam = await prisma.exam.findUnique({ where: { id: examId } });
  if (!exam) throw new Error("Exam not found.");
  if (exam.status !== "Published") throw new Error("This exam isn't open.");

  const now = Date.now();
  if (exam.startAt && now < new Date(exam.startAt).getTime())
    throw new Error("This exam hasn't started yet.");
  if (exam.endAt && now > new Date(exam.endAt).getTime())
    throw new Error("This exam has closed.");

  // Resume an existing in-progress attempt if present.
  const existing = await prisma.examAttempt.findFirst({
    where: { examId, studentId },
    orderBy: { attemptNumber: "desc" },
  });

  if (existing && existing.status === "InProgress") {
    // If it already expired, finalize it instead of resuming.
    if (new Date(existing.deadlineAt).getTime() <= now) {
      await finalizeAttempt(existing.id);
      throw new Error("Your previous attempt time has expired.");
    }
    return existing;
  }

  const priorCount = existing ? existing.attemptNumber : 0;
  if (priorCount >= exam.maxAttempts)
    throw new Error("You've used all your attempts for this exam.");

  // Deadline = min(now + duration, exam.endAt).
  let deadline = now + exam.durationMinutes * 60 * 1000;
  if (exam.endAt) deadline = Math.min(deadline, new Date(exam.endAt).getTime());

  const attempt = await prisma.examAttempt.create({
    data: {
      examId,
      studentId,
      attemptNumber: priorCount + 1,
      status: "InProgress",
      startedAt: new Date(),
      deadlineAt: new Date(deadline),
    },
  });

  // Mark assignment as started (best-effort).
  await prisma.examAssignment
    .update({ where: { examId_studentId: { examId, studentId } }, data: { status: "Started" } })
    .catch(() => {});

  return attempt;
}

// Load an attempt for the student to work on — ANSWER-SAFE (no isCorrect).
// Returns the attempt meta, the exam's questions (shuffled if configured), and
// the student's saved answers so the UI can restore state after a refresh.
export async function getAttemptForStudent(attemptId, studentId) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });
  if (!attempt || attempt.studentId !== studentId) return null;

  // Enforce expiry on read: if time's up and still in progress, finalize now.
  if (attempt.status === "InProgress" && new Date(attempt.deadlineAt).getTime() <= Date.now()) {
    await finalizeAttempt(attemptId);
    return getAttemptForStudent(attemptId, studentId); // re-read as Submitted
  }

  const examQuestions = await prisma.examQuestion.findMany({
    where: { examId: attempt.examId },
    orderBy: { order: "asc" },
    include: {
      question: { include: { options: { orderBy: { order: "asc" } } } },
    },
  });

  const savedAnswers = await prisma.examStudentAnswer.findMany({
    where: { attemptId },
  });
  const savedByEQ = {};
  for (const s of savedAnswers) savedByEQ[s.examQuestionId] = s;

  // Answer-safe question shaping — strip isCorrect.
  const questions = examQuestions.map((eq) => ({
    examQuestionId: eq.id,
    marks: eq.marks,
    order: eq.order,
    text: eq.question.text,
    subject: eq.question.subject,
    options: eq.question.options.map((o) => ({ id: o.id, text: o.text, order: o.order })),
    selectedOptionId: savedByEQ[eq.id]?.selectedOptionId ?? null,
    markedForReview: savedByEQ[eq.id]?.markedForReview ?? false,
  }));

  return {
    attemptId: attempt.id,
    status: attempt.status,
    deadlineAt: attempt.deadlineAt,
    exam: {
      id: attempt.exam.id,
      title: attempt.exam.title,
      instructions: attempt.exam.instructions,
      durationMinutes: attempt.exam.durationMinutes,
    },
    questions,
  };
}

// Save (upsert) a single answer. Deadline-checked server-side.
export async function saveAnswer(attemptId, studentId, { examQuestionId, selectedOptionId, markedForReview }) {
  const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.studentId !== studentId) throw new Error("Not your attempt.");
  if (attempt.status !== "InProgress") throw new Error("This attempt is no longer active.");
  if (new Date(attempt.deadlineAt).getTime() <= Date.now()) {
    await finalizeAttempt(attemptId);
    throw new Error("Time is up — your attempt was submitted.");
  }

  // Validate the examQuestion belongs to this exam, and the option (if any)
  // belongs to that question — prevents cross-exam/option tampering.
  const eq = await prisma.examQuestion.findUnique({
    where: { id: examQuestionId },
    include: { question: { include: { options: true } } },
  });
  if (!eq || eq.examId !== attempt.examId) throw new Error("Invalid question.");
  if (selectedOptionId && !eq.question.options.some((o) => o.id === selectedOptionId))
    throw new Error("Invalid option.");

  return prisma.examStudentAnswer.upsert({
    where: { attemptId_examQuestionId: { attemptId, examQuestionId } },
    create: {
      attemptId,
      examQuestionId,
      selectedOptionId: selectedOptionId || null,
      markedForReview: !!markedForReview,
    },
    update: {
      selectedOptionId: selectedOptionId === undefined ? undefined : selectedOptionId || null,
      markedForReview: markedForReview === undefined ? undefined : !!markedForReview,
    },
  });
}

// Finalize + GRADE an attempt. Idempotent: if already Submitted, returns as-is.
// Correct answers are read only here (server-side). Negative marking applied if
// the exam enables it.
export async function finalizeAttempt(attemptId) {
  // 1) READ + COMPUTE outside any transaction (reads don't need a tx, and this
  //    avoids the 5s interactive-transaction timeout on a remote DB that caused
  //    "Transaction not found / refers to an old closed transaction").
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });
  if (!attempt) throw new Error("Attempt not found.");
  if (attempt.status === "Submitted") return attempt; // idempotent

  const examQuestions = await prisma.examQuestion.findMany({
    where: { examId: attempt.examId },
    include: { question: { include: { options: true } } },
  });
  const answers = await prisma.examStudentAnswer.findMany({ where: { attemptId } });
  const answerByEQ = {};
  for (const a of answers) answerByEQ[a.examQuestionId] = a;

  let score = 0;
  let totalMarks = 0;
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  const negative = attempt.exam.negativeMarking;

  // Group answer ids by result so we can update in a FEW bulk calls instead of
  // one round-trip per question (which was blowing the tx timeout).
  const unansweredIds = [];
  const groups = {}; // key -> { data, ids }

  for (const eq of examQuestions) {
    totalMarks += eq.marks;
    const ans = answerByEQ[eq.id];
    const correctOption = eq.question.options.find((o) => o.isCorrect);

    if (!ans || !ans.selectedOptionId) {
      unanswered += 1;
      if (ans) unansweredIds.push(ans.id);
      continue;
    }
    const isRight = correctOption && ans.selectedOptionId === correctOption.id;
    if (isRight) {
      score += eq.marks;
      correct += 1;
      const key = `correct:${eq.marks}`;
      (groups[key] ||= { data: { isCorrect: true, marksAwarded: eq.marks }, ids: [] }).ids.push(ans.id);
    } else {
      incorrect += 1;
      const penalty = negative ? eq.negativeMarks : 0;
      score -= penalty;
      const key = `wrong:${penalty}`;
      (groups[key] ||= { data: { isCorrect: false, marksAwarded: -penalty }, ids: [] }).ids.push(ans.id);
    }
  }

  if (score < 0) score = 0;
  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 10000) / 100 : 0;

  // 2) WRITE in a single short transaction with batched updateMany calls, plus
  //    a generous timeout as a safety net.
  const updated = await prisma.$transaction(
    async (tx) => {
      // Re-check inside the tx so concurrent submits stay idempotent.
      const fresh = await tx.examAttempt.findUnique({ where: { id: attemptId }, select: { status: true } });
      if (fresh?.status === "Submitted") {
        return tx.examAttempt.findUnique({ where: { id: attemptId } });
      }

      const ops = [];
      if (unansweredIds.length) {
        ops.push(tx.examStudentAnswer.updateMany({ where: { id: { in: unansweredIds } }, data: { isCorrect: null, marksAwarded: 0 } }));
      }
      for (const { data, ids } of Object.values(groups)) {
        if (ids.length) ops.push(tx.examStudentAnswer.updateMany({ where: { id: { in: ids } }, data }));
      }
      await Promise.all(ops);

      const res = await tx.examAttempt.update({
        where: { id: attemptId },
        data: {
          status: "Submitted",
          submittedAt: new Date(),
          score,
          totalMarks,
          percentage,
          correctCount: correct,
          incorrectCount: incorrect,
          unansweredCount: unanswered,
        },
      });

      await tx.examAssignment
        .update({ where: { examId_studentId: { examId: attempt.examId, studentId: attempt.studentId } }, data: { status: "Submitted" } })
        .catch(() => {});

      return res;
    },
    { timeout: 20000, maxWait: 10000 }
  );

  return updated;
}

// Submit on the student's request (ownership-checked, then grade).
export async function submitAttempt(attemptId, studentId) {
  const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt || attempt.studentId !== studentId) throw new Error("Not your attempt.");
  return finalizeAttempt(attemptId);
}

// Result view for a student — respects the exam's results-release policy and
// answer-review setting. Returns { released, result, review? }.
export async function getStudentResult(attemptId, studentId) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });
  if (!attempt || attempt.studentId !== studentId) return null;
  if (attempt.status !== "Submitted") return { released: false, reason: "not_submitted" };

  const exam = attempt.exam;
  const now = Date.now();
  let released = false;
  if (exam.resultsReleaseMode === "AfterSubmit") released = true;
  else if (exam.resultsReleaseMode === "AfterEnd") released = exam.endAt ? now > new Date(exam.endAt).getTime() : true;
  else released = false; // Manual -> admin releases (not modeled yet) -> hidden

  const result = {
    score: attempt.score,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    correctCount: attempt.correctCount,
    incorrectCount: attempt.incorrectCount,
    unansweredCount: attempt.unansweredCount,
    passed: attempt.score != null ? attempt.score >= exam.passingMarks : null,
    passingMarks: exam.passingMarks,
    submittedAt: attempt.submittedAt,
    title: exam.title,
  };

  if (!released) return { released: false, reason: "policy", result: { title: exam.title } };

  // Optional per-question review (includes correct answer — allowed AFTER submit).
  let review = null;
  if (exam.answerReviewEnabled) {
    const examQuestions = await prisma.examQuestion.findMany({
      where: { examId: exam.id },
      orderBy: { order: "asc" },
      include: { question: { include: { options: { orderBy: { order: "asc" } } } } },
    });
    const answers = await prisma.examStudentAnswer.findMany({ where: { attemptId } });
    const byEQ = {};
    for (const a of answers) byEQ[a.examQuestionId] = a;
    review = examQuestions.map((eq) => {
      const ans = byEQ[eq.id];
      const correct = eq.question.options.find((o) => o.isCorrect);
      return {
        order: eq.order,
        text: eq.question.text,
        marks: eq.marks,
        explanation: eq.question.explanation,
        options: eq.question.options.map((o) => ({ id: o.id, text: o.text, isCorrect: o.isCorrect })),
        selectedOptionId: ans?.selectedOptionId ?? null,
        isCorrect: ans?.isCorrect ?? null,
        marksAwarded: ans?.marksAwarded ?? 0,
      };
    });
  }

  return { released: true, result, review };
}

// --- Question hard-delete (after exams complete) ---------------------------

// Whether a bank question can be permanently deleted. Allowed when it is not
// used by any exam, OR every exam that uses it is Closed/finished with no
// in-progress attempts. Returns { deletable, reason }.
export async function questionDeletable(questionId) {
  const links = await prisma.examQuestion.findMany({
    where: { questionId },
    include: { exam: { select: { id: true, status: true, endAt: true } } },
  });

  if (links.length === 0) return { deletable: true };

  const now = Date.now();
  for (const link of links) {
    const exam = link.exam;
    const ended = exam.endAt ? new Date(exam.endAt).getTime() < now : false;
    const finished = exam.status === "Closed" || ended;
    if (!finished) {
      return { deletable: false, reason: "An exam using this question is still active." };
    }
    // Also ensure no in-progress attempts on that exam.
    const active = await prisma.examAttempt.count({
      where: { examId: exam.id, status: "InProgress" },
    });
    if (active > 0) {
      return { deletable: false, reason: "An attempt on this question's exam is still in progress." };
    }
  }
  return { deletable: true };
}

// Permanently delete a bank question (and its options). Only call after
// questionDeletable() passes. ExamQuestion rows referencing it are removed
// first so historical ExamStudentAnswer rows (if any) don't block the delete —
// but since we only allow deletion once exams are finished, this is safe.
export async function deleteQuestionHard(questionId) {
  return prisma.$transaction(async (tx) => {
    // Remove student answers tied to this question's exam-question links, then
    // the links, then the question (+options cascade).
    const links = await tx.examQuestion.findMany({ where: { questionId }, select: { id: true } });
    const linkIds = links.map((l) => l.id);
    if (linkIds.length) {
      await tx.examStudentAnswer.deleteMany({ where: { examQuestionId: { in: linkIds } } });
      await tx.examQuestion.deleteMany({ where: { id: { in: linkIds } } });
    }
    await tx.examQuestionBank.delete({ where: { id: questionId } });
    return true;
  });
}
