"use client";

import { useState } from "react";
import { FileTextIcon, PlayCircleIcon, ChevronIcon } from "./icons";

// LMS material viewer: a two-pane layout (lesson list + embedded document).
//
// - PDFs render inline via <iframe> straight from our /api/materials route.
// - PPT/PPTX render through Microsoft's Office Online viewer, which needs a
//   publicly reachable absolute URL. `siteUrl` is passed from the server; when
//   it's a localhost URL the embed can't reach the file, so we show a clear
//   "open/download" fallback instead of a broken frame.
//
// Props:
//   materials: loose files at the course root
//              [{ file, title, kind: "pdf"|"ppt", ext, href }]
//   modules:   optional sub-folders -> [{ name, title, materials: [...] }]
//   siteUrl:   absolute site base (e.g. https://hikeready.vercel.app)
export function MaterialViewer({ materials = [], modules = [], siteUrl }) {
  // Build a flat, ordered list for selection, plus the grouped structure for
  // display. Loose files come first (if any), then each module's files.
  const groups = [
    ...(materials.length ? [{ key: "__root", title: null, materials }] : []),
    ...modules.map((m) => ({ key: m.name, title: m.title, materials: m.materials })),
  ];
  const flat = groups.flatMap((g) => g.materials);

  const [activeHref, setActiveHref] = useState(flat[0]?.href ?? null);
  const [navOpen, setNavOpen] = useState(false);

  const active = flat.find((m) => m.href === activeHref) ?? flat[0];
  const isLocal = !siteUrl || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])/i.test(siteUrl);

  const absoluteHref = `${siteUrl || ""}${active.href}`;
  const downloadHref = `${active.href}?download=1`;

  const select = (href) => {
    setActiveHref(href);
    setNavOpen(false);
  };

  const renderItem = (m) => {
    const activeItem = m.href === active.href;
    const Icon = m.kind === "ppt" ? PlayCircleIcon : FileTextIcon;
    return (
      <li key={m.href}>
        <button
          type="button"
          onClick={() => select(m.href)}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
            activeItem
              ? "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
          }`}
        >
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              activeItem
                ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300"
                : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate">{m.title}</span>
            <span className="block text-[10px] font-medium uppercase tracking-wide text-zinc-400">
              {m.ext}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[280px_1fr]">
      {/* Lesson list */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <button
          type="button"
          onClick={() => setNavOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm font-semibold text-zinc-700 lg:hidden dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <span>Materials ({flat.length})</span>
          <ChevronIcon open={navOpen} />
        </button>

        <div className={`${navOpen ? "block" : "hidden"} mt-2 lg:mt-0 lg:block`}>
          {groups.map((g) => (
            <div key={g.key} className="mb-3 last:mb-0">
              {g.title && (
                <p className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {g.title}
                </p>
              )}
              <ul className="space-y-1">{g.materials.map(renderItem)}</ul>
            </div>
          ))}
        </div>
      </aside>

      {/* Viewer */}
      <section className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
            {active.title}
          </h2>
          <div className="flex items-center gap-2">
            <a
              href={active.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-emerald-700"
            >
              Open in new tab
            </a>
            <a
              href={downloadHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
            >
              Download
            </a>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
          <MaterialFrame
            key={active.href}
            material={active}
            absoluteHref={absoluteHref}
            isLocal={isLocal}
          />
        </div>
      </section>
    </div>
  );
}

function MaterialFrame({ material, absoluteHref, isLocal }) {
  // PDFs embed directly — the browser's native viewer handles them.
  if (material.kind === "pdf") {
    return (
      <iframe
        src={material.href}
        title={material.title}
        className="h-[75vh] w-full"
      />
    );
  }

  // PPT/PPTX: Office Online viewer needs a public URL it can fetch.
  if (material.kind === "ppt") {
    if (isLocal) {
      return (
        <div className="flex h-[40vh] flex-col items-center justify-center p-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <PlayCircleIcon className="h-7 w-7" />
          </span>
          <h3 className="mt-4 text-base font-semibold text-zinc-900 dark:text-white">
            Preview available after deploy
          </h3>
          <p className="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            PowerPoint files preview through Microsoft&apos;s Office viewer, which
            needs a public URL. On localhost that isn&apos;t reachable, so open or
            download the file instead.
          </p>
          <a
            href={material.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            Open {material.ext}
          </a>
        </div>
      );
    }

    const office = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
      absoluteHref
    )}`;
    return (
      <iframe
        src={office}
        title={material.title}
        className="h-[75vh] w-full"
        allowFullScreen
      />
    );
  }

  return null;
}
