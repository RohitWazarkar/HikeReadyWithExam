import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ExamQuestionBank } from "@/components/ExamQuestionBank";
import { LayersIcon } from "@/components/icons";

export const metadata = {
  title: "Admin — Exam Question Bank",
  description: "Manage MCQ questions for exams.",
};

export default async function ExamQuestionBankPage() {
  await requireAdmin();

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">Home</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/admin" className="hover:text-emerald-600 dark:hover:text-emerald-400">Admin</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">Exam Question Bank</span>
      </nav>

      <header className="animate-in mb-8">
        <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          <LayersIcon className="h-4 w-4" /> Admin · Exams
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Question bank
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Create and manage reusable MCQ questions. These can be added to exams later.
        </p>
      </header>

      <ExamQuestionBank />
    </main>
  );
}
