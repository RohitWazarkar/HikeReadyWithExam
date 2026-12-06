"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronIcon,
  BookIcon,
  SettingsIcon,
  HomeIcon,
  MailIcon,
  UserIcon,
  InfoIcon,
  LayersIcon,
  HelpIcon,
} from "./icons";

// A single collapsible category group with its topics nested underneath.
function CategoryGroup({ category, pathname, onNavigate }) {
  const categoryHref = `/category/${category.slug}`;
  const isActiveCategory = pathname === categoryHref;
  const hasActiveTopic = category.topics.some(
    (t) => pathname === `/topic/${t.slug}`
  );
  // Open by default if we're somewhere inside this category.
  const [open, setOpen] = useState(isActiveCategory || hasActiveTopic);

  return (
    <li>
      <div className="flex items-center">
        <Link
          href={categoryHref}
          onClick={onNavigate}
          className={`flex-1 truncate rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            isActiveCategory
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          }`}
        >
          {category.name}
        </Link>
        {category.topics.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Collapse" : "Expand"}
            className="ml-1 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
          >
            <ChevronIcon open={open} />
          </button>
        )}
      </div>

      {open && category.topics.length > 0 && (
        <ul className="mt-1 space-y-0.5 border-l border-zinc-200 pl-3 dark:border-zinc-800">
          {category.topics.map((t) => {
            const topicHref = `/topic/${t.slug}`;
            const active = pathname === topicHref;
            return (
              <li key={t.id}>
                <Link
                  href={topicHref}
                  onClick={onNavigate}
                  className={`flex items-center gap-2 truncate rounded-lg px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-emerald-50 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                      : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  }`}
                >
                  <BookIcon className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  <span className="truncate">{t.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

// A flat link row for the general / domain menus.
function MenuLink({ href, icon: Icon, label, active, onNavigate }) {
  return (
    <li>
      <Link
        href={href}
        onClick={onNavigate}
        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
          active
            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        }`}
      >
        {Icon && <Icon className="h-4 w-4 shrink-0 opacity-70" />}
        <span className="truncate">{label}</span>
      </Link>
    </li>
  );
}

// The sidebar content adapts to WHERE you are:
//   - Home                         -> general menu (Contact / About / Settings / Sign up)
//   - /interview (domain picker)   -> domain menu (IT / Medical Coding)
//   - inside a domain/category/topic -> the browse tree (subjects + topics)
export function SidebarContent({ nav, navAll, domains = [], userDomain = null, isAuthed = false, onNavigate }) {
  const pathname = usePathname();

  // Logged out: the app is gated behind login, so the sidebar only offers the
  // public entry points — no content/browse options.
  if (!isAuthed) {
    return (
      <nav className="flex h-full flex-col">
        <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Menu
        </p>
        <ul className="space-y-1">
          <MenuLink href="/" icon={HomeIcon} label="Home" active={pathname === "/"} onNavigate={onNavigate} />
          <MenuLink href="/login" icon={UserIcon} label="Log In" active={pathname === "/login"} onNavigate={onNavigate} />
          <MenuLink href="/signup" icon={UserIcon} label="Sign Up" active={pathname === "/signup"} onNavigate={onNavigate} />
          <MenuLink href="/contact" icon={MailIcon} label="Contact Us" active={pathname === "/contact"} onNavigate={onNavigate} />
        </ul>
        <div className="mt-auto pt-3 px-3">
          <p className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-300">
            Log in to access interview questions, courses, and practice.
          </p>
        </div>
      </nav>
    );
  }

  // Decide the sidebar "mode" from the path.
  const isHome = pathname === "/";
  const isDomainPicker = pathname === "/interview";
  const isBrowse =
    pathname.startsWith("/interview/") ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/topic/") ||
    pathname.startsWith("/section/") ||
    pathname === "/practice";

  // Which section's subjects should the browse tree show? Derive it from the
  // current path so, e.g., /section/tutorials shows only tutorial subjects
  // (not the interview subjects). Falls back to the provided `nav` when we
  // can't resolve a section (keeps interview behaviour by default).
  const all = Array.isArray(navAll) ? navAll : [];
  let browseNav = nav;
  if (all.length > 0) {
    let sectionSlug = null;
    if (pathname.startsWith("/section/")) {
      sectionSlug = pathname.split("/")[2] || null;
    } else if (pathname.startsWith("/category/")) {
      const catSlug = pathname.split("/")[2];
      sectionSlug = all.find((c) => c.slug === catSlug)?.sectionSlug ?? null;
    } else if (pathname.startsWith("/topic/")) {
      const topicSlug = pathname.split("/")[2];
      sectionSlug =
        all.find((c) => c.topics.some((t) => t.slug === topicSlug))
          ?.sectionSlug ?? null;
    } else if (pathname.startsWith("/interview") || pathname === "/practice") {
      sectionSlug = "interview";
    }

    if (sectionSlug) {
      browseNav = all.filter((c) => c.sectionSlug === sectionSlug);
      // Scope to the logged-in user's domain (e.g. a Medical Coding user only
      // sees Medical Coding subjects, not IT). Only applies to the interview
      // section, where domains exist; other sections are unaffected. Categories
      // without a domainSlug stay visible so nothing disappears unexpectedly.
      if (userDomain && sectionSlug === "interview") {
        browseNav = browseNav.filter(
          (c) => !c.domainSlug || c.domainSlug === userDomain
        );
      }
    }
  }

  // --- Home: general menu ---------------------------------------------------
  if (isHome || (!isDomainPicker && !isBrowse)) {
    return (
      <nav className="flex h-full flex-col">
        <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Menu
        </p>
        <ul className="space-y-1">
          <MenuLink href="/" icon={HomeIcon} label="Home" active={pathname === "/"} onNavigate={onNavigate} />
          <MenuLink href="/interview" icon={LayersIcon} label="Interview Questions" active={false} onNavigate={onNavigate} />
          <MenuLink href="/learn" icon={BookIcon} label="Learn" active={pathname === "/learn" || pathname.startsWith("/learn/")} onNavigate={onNavigate} />
          <MenuLink href="/exams" icon={HelpIcon} label="My Exams" active={pathname === "/exams" || pathname.startsWith("/exams/")} onNavigate={onNavigate} />
          <MenuLink href="/about" icon={InfoIcon} label="About Us" active={pathname === "/about"} onNavigate={onNavigate} />
          <MenuLink href="/contact" icon={MailIcon} label="Contact Us" active={pathname === "/contact"} onNavigate={onNavigate} />
          <MenuLink href="/signup" icon={UserIcon} label="Sign Up" active={pathname === "/signup"} onNavigate={onNavigate} />
        </ul>
        <div className="mt-auto pt-3">
          <MenuLink href="/settings" icon={SettingsIcon} label="Settings" active={pathname === "/settings"} onNavigate={onNavigate} />
        </div>
      </nav>
    );
  }

  // --- Interview domain picker: list domains --------------------------------
  if (isDomainPicker) {
    // Scope to the user's domain if they have one.
    const visibleDomains = userDomain
      ? domains.filter((d) => d.slug === userDomain)
      : domains;
    return (
      <nav className="flex h-full flex-col">
        <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Domains
        </p>
        <ul className="space-y-1">
          {visibleDomains.map((d) => (
            <MenuLink
              key={d.id}
              href={`/interview/${d.slug}`}
              icon={LayersIcon}
              label={d.name}
              active={pathname === `/interview/${d.slug}`}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
        <div className="mt-auto pt-3">
          <MenuLink href="/settings" icon={SettingsIcon} label="Settings" active={false} onNavigate={onNavigate} />
        </div>
      </nav>
    );
  }

  // --- Browse: the subjects/topics tree -------------------------------------
  return (
    <nav className="flex h-full flex-col">
      <p className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">
        Browse
      </p>
      <ul className="space-y-1">
        {browseNav.map((c) => (
          <CategoryGroup
            key={c.id}
            category={c}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
      {browseNav.length === 0 && (
        <p className="px-3 text-sm text-zinc-500">No subjects here yet.</p>
      )}

      <div className="mt-auto pt-3">
        <MenuLink href="/settings" icon={SettingsIcon} label="Settings" active={pathname === "/settings"} onNavigate={onNavigate} />
      </div>
    </nav>
  );
}
