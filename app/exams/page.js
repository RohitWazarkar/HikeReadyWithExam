import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { StudentExams } from "@/components/StudentExams";
import { HelpIcon } from "@/components/icons";

export const metadata = {
  title: "My Exams",
  description: "Examinations assigned to you.",
};

export default async function ExamsPage() {
  const user = await requireUser();
  const firstName = (user.name || "").trim().split(/\s+/)[0] || "there";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">Home</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">My Exams</span>
      </nav>

      <header className="animate-in mb-8">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
          <HelpIcon className="h-4 w-4" /> Examinations
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Your exams, {firstName}
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Exams assigned to your account. Start one when it&apos;s available.
        </p>
      </header>

      <StudentExams />
    </main>
  );
}
