import Link from "next/link";
import { notFound } from "next/navigation";
import { getModule } from "@/lib/materials";
import { getSiteUrl } from "@/lib/site";
import { requireUser } from "@/lib/auth";
import { MaterialViewer } from "@/components/MaterialViewer";

export async function generateMetadata({ params }) {
  const { course: courseSlug, module: moduleName } = await params;
  const mod = await getModule(courseSlug, moduleName);
  if (!mod) return { title: "Topic not found" };
  return {
    title: `${mod.title} — ${mod.course.title}`,
    description: `Materials for ${mod.title} in ${mod.course.title}.`,
  };
}

export default async function ModulePage({ params }) {
  await requireUser();
  const { course: courseSlug, module: moduleName } = await params;
  const mod = await getModule(courseSlug, moduleName);
  if (!mod) notFound();

  const siteUrl = getSiteUrl();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link href="/learn" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Learn
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <Link
          href={`/learn/${encodeURIComponent(mod.course.slug)}`}
          className="hover:text-emerald-600 dark:hover:text-emerald-400"
        >
          {mod.course.title}
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">{mod.title}</span>
      </nav>

      {/* Header */}
      <header className="animate-in">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {mod.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {mod.course.title} ·{" "}
          {mod.materials.length}{" "}
          {mod.materials.length === 1 ? "material" : "materials"}
        </p>
      </header>

      <MaterialViewer materials={mod.materials} siteUrl={siteUrl} />
    </main>
  );
}
