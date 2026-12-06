import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
async function countSafe(label, fn) {
  try { console.log(label.padEnd(16), await fn()); }
  catch (e) { console.log(label.padEnd(16), "ERR:", String(e.message).split("\n")[0].slice(0, 60)); }
}
try {
  await countSafe("Category", () => p.category.count());
  await countSafe("Topic", () => p.topic.count());
  await countSafe("Question", () => p.question.count());
  await countSafe("User", () => p.user.count());
  await countSafe("Bookmark", () => p.bookmark.count());
  await countSafe("Progress", () => p.progress.count());
  await countSafe("Comment", () => p.comment.count());
  await countSafe("Plan", () => p.plan.count());
  await countSafe("Subscription", () => p.subscription.count());
  await countSafe("Payment", () => p.payment.count());
  await countSafe("Exam", () => p.exam.count());
  await countSafe("ExamQuestionBank", () => p.examQuestionBank.count());
  await countSafe("ExamAttempt", () => p.examAttempt.count());
} finally {
  await p.$disconnect();
}
