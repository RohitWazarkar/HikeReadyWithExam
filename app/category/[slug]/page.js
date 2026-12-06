import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCategoryBySlug, getDomainSlugForCategory } from "@/lib/queries";
import { requireUser } from "@/lib/auth";
import { LinkCard } from "@/components/Card";
import { SITE } from "@/lib/site";

// Per-page SEO: each category gets its own title/description/canonical.
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };

  const title = `${category.name} Interview Questions`;
  const description =
    category.description ||
    `${category.name} interview questions and answers on ${SITE.name}.`;
  const url = `/category/${category.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} — ${SITE.name}`, description, url },
    twitter: { title: `${title} — ${SITE.name}`, description },
  };
}

// In this version of Next.js, `params` is a Promise and must be awaited.
export default async function CategoryPage({ params }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) notFound();

  // Must be logged in; also scope to the user's domain (a Medical Coding user
  // can't open an IT subject and vice versa). Only enforced for interview-
  // section subjects; other sections are open.
  const user = await requireUser();
  if (user?.domain) {
    const catDomain = await getDomainSlugForCategory(category);
    const isInterviewSubject = (category.sectionId ?? "sec_interview") === "sec_interview";
    if (isInterviewSubject && catDomain && catDomain !== user.domain) {
      redirect(`/interview/${user.domain}`);
    }
  }

  // Split topics into a "Practice Solved Queries" section (the SQL g1..g11
  // practice track, slug prefix "dbms-sql-g") and everything else. This keeps
  // the long practice list tucked into its own section and orders it 1 -> 11
  // numerically instead of alphabetically (1, 10, 11, 2, ...).
  const practiceGroupNum = (slug) => {
    const m = slug.match(/-g(\d+)-/);
    return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
  };
  const practiceTopics = category.topics
    .filter((t) => t.slug.startsWith("dbms-sql-g"))
    .sort((a, b) => practiceGroupNum(a.slug) - practiceGroupNum(b.slug));
  const mainTopics = category.topics.filter(
    (t) => !t.slug.startsWith("dbms-sql-g")
  );

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">{category.name}</span>
      </nav>

      {/* Header */}
      <header className="animate-in rounded-2xl border border-zinc-200 bg-gradient-to-br from-emerald-50 to-white p-8 dark:border-zinc-800 dark:from-emerald-950/30 dark:to-zinc-900">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
          {category.name}
        </h1>
        {category.description ? (
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">
            {category.description}
          </p>
        ) : null}
        <p className="mt-3 text-sm font-medium text-emerald-700 dark:text-emerald-400">
          {category.topics.length} {category.topics.length === 1 ? "topic" : "topics"}
        </p>
      </header>

      {/* Topics */}
      <h2 className="mt-10 text-xl font-semibold text-zinc-900 dark:text-white">
        Topics
      </h2>

      {mainTopics.length === 0 ? (
        <p className="mt-6 rounded-lg border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700">
          No topics in this category yet.
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {mainTopics.map((t, i) => (
            <LinkCard
              key={t.id}
              index={i}
              href={`/topic/${t.slug}`}
              title={t.name}
              meta={`${t.questionCount} ${
                t.questionCount === 1 ? "question" : "questions"
              }`}
            />
          ))}
        </div>
      )}

      {/* Practice Solved Queries — the SQL g1..g11 practice track */}
      {practiceTopics.length > 0 ? (
        <section className="mt-12">
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-white">
            Practice Solved Queries
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            A guided set of solved SQL queries, ordered from beginner to
            advanced.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {practiceTopics.map((t, i) => (
              <LinkCard
                key={t.id}
                index={i}
                href={`/topic/${t.slug}`}
                title={t.name}
                meta={`${t.questionCount} ${
                  t.questionCount === 1 ? "question" : "questions"
                }`}
              />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
