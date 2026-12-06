import { requireUser } from "@/lib/auth";
import { ExamRunner } from "@/components/ExamRunner";

export const metadata = {
  title: "Exam in progress",
  robots: { index: false },
};

export default async function AttemptPage({ params }) {
  await requireUser();
  const { id, attemptId } = await params;
  return <ExamRunner examId={id} attemptId={attemptId} />;
}
