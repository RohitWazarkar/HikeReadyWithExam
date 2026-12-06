import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { models } from "@/lib/db";
import { AdminConsole } from "@/components/AdminConsole";
import { LayersIcon } from "@/components/icons";

export const metadata = {
  title: "Admin — Control Panel",
  description: "Run read-only queries against the data.",
};

export default async function AdminConsolePage() {
  await requireAdmin();
  const collections = Object.keys(models);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/admin" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Admin
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">Control Panel</span>
      </nav>

      {/* Header */}
      <header className="animate-in mb-8">
        <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          <LayersIcon className="h-4 w-4" /> Admin · Control Panel
        </div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Query test area
        </h1>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Run read-only queries against any table and inspect the results. The
          table names are listed on the right for reference.
        </p>
      </header>

      <AdminConsole collections={collections} />
    </main>
  );
}
