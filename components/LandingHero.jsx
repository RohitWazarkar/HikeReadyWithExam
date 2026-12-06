import Link from "next/link";
import { VantaBackground } from "./VantaBackground";
import {
  ArrowRightIcon,
  FileTextIcon,
  CheckSquareIcon,
  PlayCircleIcon,
  BookIcon,
  SparkleIcon,
  LayersIcon,
  HelpIcon,
} from "./icons";

// Logged-out landing page: a marketing-style hero with prominent Login / Sign
// Up CTAs, value props, and a feature preview. Image placeholders are easy to
// swap for real photos later (drop files in /public and set the `src`).

const HIGHLIGHTS = [
  {
    icon: FileTextIcon,
    title: "Curated interview Q&A",
    text: "Hundreds of questions with clear answers across DSA, DBMS, .NET, JavaScript, and Medical Coding.",
  },
  {
    icon: BookIcon,
    title: "Course materials",
    text: "Open slide decks and PDFs right in your browser, organized by subject and topic.",
  },
  {
    icon: CheckSquareIcon,
    title: "Mock tests",
    text: "Timed multiple-choice tests to check your readiness before the real thing.",
  },
  {
    icon: SparkleIcon,
    title: "Personalized for you",
    text: "Tell us your goals and we surface the subjects and tracks that matter to you.",
  },
];

const PREVIEW = [
  { label: "Interview Questions", image: "/interview_Questionsimage_for_card_option_in_website.jpg", icon: FileTextIcon },
  { label: "Course Materials", image: "/DotNet.png", icon: BookIcon },
  { label: "MCQ Mock Tests", image: "/mcq_mock_test_card_image_for_website.jpg", icon: CheckSquareIcon },
  { label: "From-Scratch Tutorials", image: "/tutorials_from_the_scratch_learning.jpg", icon: PlayCircleIcon },
];

const STATS = [
  { value: "800+", label: "Interview questions" },
  { value: "6", label: "IT subjects" },
  { value: "2", label: "Career domains" },
  { value: "100%", label: "Free to start" },
];

export function LandingHero() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      {/* Hero */}
      <section className="animate-in relative grid grid-cols-1 items-center gap-10 overflow-hidden rounded-3xl lg:grid-cols-2">
        {/* Subtle animated net behind the hero (decorative, low opacity) */}
        <VantaBackground className="pointer-events-none absolute inset-0 -z-10 opacity-40" />
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            <SparkleIcon className="h-3.5 w-3.5" /> Interview prep, done right
          </span>

          <h1 className="mt-4 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl dark:text-white">
            Land your next role with{" "}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
              HikeReady
            </span>
          </h1>

          <p className="mt-4 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
            Practice real interview questions, study slide decks and PDFs, take mock
            tests, and prepare with a plan tailored to your goals — all in one place.
          </p>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow-sm shadow-emerald-500/20 transition-all hover:-translate-y-0.5 hover:bg-emerald-700 hover:shadow-lg hover:shadow-emerald-500/25 active:scale-95"
            >
              Get started free <ArrowRightIcon className="h-5 w-5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 text-base font-semibold text-zinc-700 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-700 active:scale-95 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-700 dark:hover:text-emerald-300"
            >
              Log in
            </Link>
          </div>

          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-500">
            No credit card required. Create an account and start in seconds.
          </p>
        </div>

        {/* Hero image placeholder — swap /public image later */}
        <div className="relative">
          <div className="animate-in overflow-hidden rounded-3xl border border-zinc-200 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-500 shadow-xl dark:border-zinc-800">
            <div className="relative aspect-[4/3] w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/shared%20image.jpg"
                alt="Students preparing for interviews"
                className="h-full w-full object-cover opacity-95"
              />
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
            </div>
          </div>
          {/* Floating accent card */}
          <div className="absolute -bottom-5 -left-5 hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-lg sm:block dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <HelpIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-zinc-900 dark:text-white">800+ questions</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">with clear answers</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="mt-16 grid grid-cols-2 gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:grid-cols-4 dark:border-zinc-800 dark:bg-zinc-900">
        {STATS.map((s) => (
          <div key={s.label} className="text-center">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">{s.label}</p>
          </div>
        ))}
      </section>

      {/* Value props */}
      <section className="mt-16">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
            Everything you need to get ready
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
            One place for questions, study material, and mock tests — tailored to your goals.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((h, i) => {
            const Icon = h.icon;
            return (
              <div
                key={h.title}
                style={{ animationDelay: `${i * 70}ms` }}
                className="animate-in rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/10 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-emerald-700"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-white">{h.title}</h3>
                <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{h.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature preview (locked behind login) */}
      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              A peek inside
            </h2>
            <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
              Sign in to unlock the full experience and your personalized dashboard.
            </p>
          </div>
          <LayersIcon className="hidden h-8 w-8 text-emerald-500 sm:block" />
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PREVIEW.map((p, i) => {
            const Icon = p.icon;
            return (
              <div
                key={p.label}
                style={{ animationDelay: `${i * 70}ms` }}
                className="animate-in group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="relative h-32 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image}
                    alt={p.label}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white backdrop-blur">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-white">{p.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA band */}
      <section className="mt-16 overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-8 text-center sm:p-12 dark:border-emerald-900/40 dark:from-emerald-950/40 dark:via-zinc-950 dark:to-teal-950/30">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Ready to start preparing?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">
          Create your free account and tell us your goals — we&apos;ll tailor the content to you.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-95"
          >
            Create free account <ArrowRightIcon className="h-5 w-5" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 text-base font-semibold text-zinc-700 transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-700 active:scale-95 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            I already have an account
          </Link>
        </div>
      </section>
    </main>
  );
}
