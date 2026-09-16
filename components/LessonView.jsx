"use client";

import { useState } from "react";
import { Markdown } from "./Markdown";
import { ChevronIcon, ArrowRightIcon } from "./icons";

// A document-style reading experience for tutorial lessons.
// Left: a numbered list of lessons (the "chapters"). Right: the selected
// lesson rendered as a clean, formatted article from its Markdown body.
// No voting / no reveal-answer — it reads like a nicely formatted .md page.
export function LessonView({ lessons }) {
  const [activeId, setActiveId] = useState(lessons[0]?.id ?? null);
  const [navOpen, setNavOpen] = useState(false); // mobile drawer

  const activeIndex = Math.max(
    0,
    lessons.findIndex((l) => l.id === activeId)
  );
  const active = lessons[activeIndex] ?? lessons[0];
  const prev = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const next =
    activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;

  // Strip a leading "N. " from the stored title for cleaner display.
  const cleanTitle = (t) => (t || "").replace(/^\s*\d+\.\s*/, "");

  const go = (id) => {
    setActiveId(id);
    setNavOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[260px_1fr]">
      {/* Lesson list */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-700 lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          aria-expanded={navOpen}
        >
          Lessons ({lessons.length})
          <span className={navOpen ? "rotate-180 transition-transform" : "transition-transform"}>
            <ChevronIcon open={navOpen} />
          </span>
        </button>

        <nav
          className={`${navOpen ? "block" : "hidden"} mt-2 lg:mt-0 lg:block`}
          aria-label="Lessons"
        >
          <p className="mb-2 hidden px-1 text-xs font-semibold uppercase tracking-wide text-zinc-400 lg:block">
            Lessons
          </p>
          <ol className="space-y-1">
            {lessons.map((l, i) => {
              const isActive = l.id === active?.id;
              return (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => go(l.id)}
                    className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                        : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="min-w-0">{cleanTitle(l.title)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </aside>

      {/* Lesson article */}
      <article className="min-w-0">
        <div className="animate-in rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
            Lesson {activeIndex + 1} of {lessons.length}
          </p>
          <div className="mt-3">
            <Markdown>{active?.bodyMd || "_No content yet._"}</Markdown>
          </div>
        </div>

        {/* Prev / Next navigation */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-stretch sm:justify-between">
          {prev ? (
            <button
              type="button"
              onClick={() => go(prev.id)}
              className="group flex flex-1 items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="rotate-180 text-zinc-400 group-hover:text-emerald-500">
                <ArrowRightIcon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs text-zinc-400">Previous</span>
                <span className="block truncate text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  {cleanTitle(prev.title)}
                </span>
              </span>
            </button>
          ) : (
            <span className="hidden flex-1 sm:block" />
          )}

          {next ? (
            <button
              type="button"
              onClick={() => go(next.id)}
              className="group flex flex-1 items-center justify-end gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-right transition-all hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span className="min-w-0">
                <span className="block text-xs text-zinc-400">Next</span>
                <span className="block truncate text-sm font-medium text-zinc-700 dark:text-zinc-200">
                  {cleanTitle(next.title)}
                </span>
              </span>
              <span className="text-zinc-400 group-hover:text-emerald-500">
                <ArrowRightIcon className="h-4 w-4" />
              </span>
            </button>
          ) : (
            <span className="hidden flex-1 sm:block" />
          )}
        </div>
      </article>
    </div>
  );
}
