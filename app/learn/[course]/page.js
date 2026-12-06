import Link from "next/link";
import { notFound } from "next/navigation";
import { getCourse } from "@/lib/materials";
import { getSiteUrl } from "@/lib/site";
import { requireUser } from "@/lib/auth";
import { MaterialViewer } from "@/components/MaterialViewer";
import {
  SparkleIcon,
  BookIcon,
  LayersIcon,
  ArrowRightIcon,
  FileTextIcon,
  PlayCircleIcon,
} from "@/components/icons";

export async function generateMetadata({ params }) {
  const { course: slug } = await params;
  const course = await getCourse(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: `${course.title} — Learn`,
    description:
      course.description ||
      `Slide decks and PDF materials for ${course.title}.`,
  };
}

// Distinct gradients for topic banners.
const BANNERS = [
  "from-emerald-500 to-teal-500",
  "from-sky-500 to-indigo-500",
  "from-violet-500 to-fuchsia-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-cyan-500 to-blue-500",
];

export default async function CoursePage({ params }) {
  await requireUser();
  const { course: slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();

  const siteUrl = getSiteUrl();
  const hasModules = course.modules.length > 0;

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
        <span className="text-zinc-700 dark:text-zinc-300">{course.title}</span>
      </nav>

      {/* Header */}
      <header className="animate-in">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {course.title}
        </h1>
        {course.description && (
          <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
            {course.description}
          </p>
        )}
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {hasModules
            ? `${course.modules.length} ${course.modules.length === 1 ? "topic" : "topics"} · ${course.allMaterials.length} materials`
            : `${course.allMaterials.length} ${course.allMaterials.length === 1 ? "material" : "materials"}`}
        </p>
      </header>

      {/* Empty course */}
      {course.allMaterials.length === 0 ? (
        <EmptyState slug={course.slug} />
      ) : hasModules ? (
        <>
          {/* Topics (modules) as cards that link to their own page */}
          <section className="mt-8">
            <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">
              Topics
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {course.modules.map((m, i) => (
                <TopicCard
                  key={m.name}
                  courseSlug={course.slug}
                  topic={m}
                  banner={BANNERS[i % BANNERS.length]}
                  index={i}
                />
              ))}
            </div>
          </section>

          {/* Any loose files sitting at the course root still get a viewer */}
          {course.materials.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-1 text-lg font-bold text-zinc-900 dark:text-white">
                More materials
              </h2>
              <MaterialViewer materials={course.materials} siteUrl={siteUrl} />
            </section>
          )}
        </>
      ) : (
        // Flat course (no modules): show the viewer directly.
        <MaterialViewer
          materials={course.materials}
          modules={course.modules}
          siteUrl={siteUrl}
        />
      )}
    </main>
  );
}

function TopicCard({ courseSlug, topic, banner, index }) {
  const count = topic.materials.length;
  // Peek at the first few lesson titles for a richer preview.
  const preview = topic.materials.slice(0, 3);
  const pdfCount = topic.materials.filter((m) => m.kind === "pdf").length;
  const pptCount = count - pdfCount;

  return (
    <Link
      href={`/learn/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topic.name)}`}
      style={{ animationDelay: `${index * 70}ms` }}
      className="animate-in group flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700"
    >
      <div className={`relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br ${banner}`}>
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-white backdrop-blur">
          <LayersIcon className="h-7 w-7" />
        </span>
        <span className="absolute bottom-2 left-3 text-sm font-semibold text-white drop-shadow">
          {topic.title}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-zinc-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-300">
            {topic.title}
          </h3>
          <ArrowRightIcon className="h-4 w-4 shrink-0 text-zinc-300 transition-all duration-300 group-hover:translate-x-1 group-hover:text-emerald-500 dark:text-zinc-600" />
        </div>

        {preview.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {preview.map((m) => (
              <li
                key={m.href}
                className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400"
              >
                {m.kind === "ppt" ? (
                  <PlayCircleIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                ) : (
                  <FileTextIcon className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                )}
                <span className="truncate">{m.title}</span>
              </li>
            ))}
            {count > preview.length && (
              <li className="pl-6 text-xs text-zinc-400">
                + {count - preview.length} more
              </li>
            )}
          </ul>
        )}

        <div className="mt-4 flex items-center gap-4 text-xs font-medium text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <BookIcon className="h-3.5 w-3.5" />
            {count} {count === 1 ? "material" : "materials"}
          </span>
          {pptCount > 0 && pdfCount > 0 && (
            <span className="text-zinc-400">
              {pdfCount} PDF · {pptCount} PPT
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

function EmptyState({ slug }) {
  return (
    <div className="animate-in mt-10 flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
        <SparkleIcon className="h-7 w-7" />
      </span>
      <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-white">
        No materials yet
      </h2>
      <p className="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
        Drop PDF or PPT files into{" "}
        <code className="rounded bg-zinc-100 px-1 py-0.5 text-xs dark:bg-zinc-800">
          content/materials/{slug}
        </code>{" "}
        and they&apos;ll appear here automatically.
      </p>
    </div>
  );
}
