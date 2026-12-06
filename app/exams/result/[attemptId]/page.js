import { requireUser } from "@/lib/auth";
import { ExamResult } from "@/components/ExamResult";

export const metadata = {
  title: "Exam result",
  robots: { index: false },
};

export default async function ResultPage({ params }) {
  await requireUser();
  const { attemptId } = await params;
  return <ExamResult attemptId={attemptId} />;
}
