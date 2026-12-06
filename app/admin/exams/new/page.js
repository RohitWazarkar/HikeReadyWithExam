import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { QuestionPaperGenerator } from "@/components/QuestionPaperGenerator";
import { LayersIcon } from "@/components/icons";

export const metadata = {
  title: "Admin — Question Paper Generation",
  description: "Create an exam: pick questions, set marks/time, assign students.",
};

export default async function NewExamPage() {
  await requireAdmin();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">Home</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/admin" className="hover:text-emerald-600 dark:hover:text-emerald-400">Admin</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/admin/exams" className="hover:text-emerald-600 dark:hover:text-emerald-400">Exams</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">New</span>
      </nav>

      <header className="animate-in mb-8">
        <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          <LayersIcon className="h-4 w-4" /> Admin · Exams
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Create an exam
        </h1>
      </header>

      <QuestionPaperGenerator />
    </main>
  );
}
