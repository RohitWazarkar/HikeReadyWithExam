"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";
import { HelpIcon, ArrowRightIcon, SparkleIcon } from "./icons";

const statusMeta = {
  Available: { label: "Available", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
  Upcoming: { label: "Upcoming", cls: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300" },
  InProgress: { label: "In progress", cls: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
  Submitted: { label: "Submitted", cls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" },
  Expired: { label: "Expired", cls: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" },
  Unavailable: { label: "Unavailable", cls: "bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300" },
};

function fmt(dt) {
  if (!dt) return null;
  try { return new Date(dt).toLocaleString(); } catch { return null; }
}

// Format a seconds count as M:SS (or H:MM:SS if an hour or more).
function fmtCountdown(totalSec) {
  if (totalSec < 0) totalSec = 0;
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export function StudentExams() {
  const router = useRouter();
  const toast = useToast();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [now, setNow] = useState(() => Date.now()); // live clock (ticks each second)

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      try {
        const res = await fetch("/api/exams");
        const data = await res.json();
        if (active) setExams(res.ok ? data.exams || [] : []);
      } catch {
        /* ignore */
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; };
  }, []);

  // Tick every second so countdowns update and Upcoming -> Available flips live.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function start(examId) {
    setBusyId(examId);
    try {
      const res = await fetch(`/api/exams/${examId}/start`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Can't start", data.error || "Try again.");
        return;
      }
      router.push(`/exams/${examId}/attempt/${data.attemptId}`);
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <p className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700">Loading your exams…</p>;
  }

  if (exams.length === 0) {
    return (
      <div className="animate-in flex flex-col items-center rounded-2xl border border-dashed border-zinc-300 p-12 text-center dark:border-zinc-700">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
          <SparkleIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-white">No exams assigned</h2>
        <p className="mt-1 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          When an admin assigns you an exam, it will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {exams.map((e, i) => {
        // Live countdown to opening, so the card updates without a reload.
        const startMs = e.startAt ? new Date(e.startAt).getTime() : null;
        const secsToOpen = startMs ? Math.ceil((startMs - now) / 1000) : 0;
        const isCountingDown = e.status === "Upcoming" && startMs && secsToOpen > 0;

        // Effective status: when an Upcoming exam's start time passes, treat it
        // as Available immediately (no page refresh needed).
        let effStatus = e.status;
        if (e.status === "Upcoming" && startMs && secsToOpen <= 0) effStatus = "Available";

        const meta = statusMeta[effStatus] || statusMeta.Unavailable;
        const canStart = effStatus === "Available";
        const canResume = effStatus === "InProgress";
        const done = effStatus === "Submitted";

        return (
          <div
            key={e.examId}
            style={{ animationDelay: `${i * 70}ms` }}
            className="animate-in flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-white">{e.title}</h3>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${meta.cls}`}>{meta.label}</span>
            </div>
            {e.description && <p className="mt-1 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">{e.description}</p>}

            <div className="mt-4 space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
              <p className="inline-flex items-center gap-1.5"><HelpIcon className="h-3.5 w-3.5" /> {e.questionCount} questions · {e.durationMinutes} min</p>
              {fmt(e.startAt) && <p>Opens: {fmt(e.startAt)}</p>}
              {fmt(e.endAt) && <p>Closes: {fmt(e.endAt)}</p>}
            </div>

            <div className="mt-5">
              {canStart && (
                <button type="button" onClick={() => start(e.examId)} disabled={busyId === e.examId} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50">
                  {busyId === e.examId ? "Starting…" : "Start examination"} <ArrowRightIcon className="h-4 w-4" />
                </button>
              )}
              {canResume && (
                <Link href={`/exams/${e.examId}/attempt/${e.attemptId}`} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-600">
                  Resume <ArrowRightIcon className="h-4 w-4" />
                </Link>
              )}
              {done && (
                <Link href={`/exams/result/${e.attemptId}`} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-300 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
                  View result
                </Link>
              )}
              {!canStart && !canResume && !done && (
                isCountingDown ? (
                  <div className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 dark:border-sky-900/50 dark:bg-sky-950/30">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-sky-600 dark:text-sky-400">Starts in</span>
                    <span className="font-mono text-2xl font-bold tabular-nums text-sky-700 dark:text-sky-300">{fmtCountdown(secsToOpen)}</span>
                  </div>
                ) : (
                  <button type="button" disabled className="inline-flex w-full cursor-not-allowed items-center justify-center rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-semibold text-zinc-400 dark:border-zinc-700">
                    {effStatus === "Expired" ? "Closed" : "Unavailable"}
                  </button>
                )
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
