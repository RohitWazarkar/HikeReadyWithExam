import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { listExams } from "@/lib/exam/db";
import { LayersIcon, ArrowRightIcon } from "@/components/icons";

export const metadata = {
  title: "Admin — Exams",
  description: "Manage online examinations.",
};

const statusBadge = (s) =>
  s === "Published"
    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
    : s === "Closed"
    ? "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
    : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300";

function fmt(dt) {
  if (!dt) return "—";
  try {
    return new Date(dt).toLocaleString();
  } catch {
    return "—";
  }
}

export default async function ExamsPage() {
  await requireAdmin();
  let exams = [];
  let error = null;
  try {
    exams = await listExams();
  } catch (err) {
    error = err?.message || "Couldn't load exams.";
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">Home</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/admin" className="hover:text-emerald-600 dark:hover:text-emerald-400">Admin</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">Exams</span>
      </nav>

      <header className="animate-in mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
            <LayersIcon className="h-4 w-4" /> Admin · Exams
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">Examinations</h1>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/exams/questions" className="rounded-xl border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
            Question Bank
          </Link>
          <Link href="/admin/exams/new" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700">
            + New exam <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : exams.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
          <p className="text-zinc-500 dark:text-zinc-400">No exams yet.</p>
          <Link href="/admin/exams/new" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Create your first exam <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Questions</th>
                <th className="px-4 py-3 font-semibold">Assigned</th>
                <th className="px-4 py-3 font-semibold">Attempts</th>
                <th className="px-4 py-3 font-semibold">Window</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {exams.map((e) => (
                <tr key={e.id} className="bg-white hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900/60">
                  <td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">{e.title}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadge(e.status)}`}>{e.status}</span></td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{e._count?.questions ?? 0}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{e._count?.assignments ?? 0}</td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{e._count?.attempts ?? 0}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400">{fmt(e.startAt)} → {fmt(e.endAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
