import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminUsers } from "@/components/AdminUsers";
import { LayersIcon } from "@/components/icons";

export const metadata = {
  title: "Admin — Users",
  description: "Manage HikeReady users.",
};

// Strip sensitive fields before passing to the client.
function safeUser({ passwordHash, ...rest }) {
  void passwordHash;
  return rest;
}

export default async function AdminPage() {
  const admin = await requireAdmin();

  const users = await db.users.findMany();
  const sorted = [...users]
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .map(safeUser);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="animate-in mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
            <LayersIcon className="h-4 w-4" /> Admin
          </div>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            User management
          </h1>
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            Signed in as {admin.name}. View and edit all registered users.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/exams"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <LayersIcon className="h-4 w-4" /> Exams
          </Link>
          <Link
            href="/admin/exams/questions"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            <LayersIcon className="h-4 w-4" /> Question Bank
          </Link>
          <Link
            href="/admin/console"
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            <LayersIcon className="h-4 w-4" /> Control Panel
          </Link>
        </div>
      </header>

      <AdminUsers initialUsers={sorted} />
    </main>
  );
}
