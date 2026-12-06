"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./Toast";

// Fisher–Yates shuffle (returns a new array) — randomizes question order.
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Format ms -> mm:ss (or hh:mm:ss).
function fmtRemaining(ms) {
  if (ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return hh > 0 ? `${pad(hh)}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
}

export function ExamRunner({ attemptId, examId }) {
  const router = useRouter();
  const toast = useToast();

  const [loaded, setLoaded] = useState(false);
  const [exam, setExam] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [current, setCurrent] = useState(0);
  const [deadline, setDeadline] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [savingId, setSavingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const submittedRef = useRef(false);

  // --- load / restore attempt ---
  const load = useCallback(async () => {
    const res = await fetch(`/api/exams/attempts/${attemptId}`);
    const data = await res.json();
    if (!res.ok) {
      toast.error("Couldn't load exam", data.error || "");
      router.push("/exams");
      return;
    }
    if (data.status === "Submitted") {
      router.replace(`/exams/result/${attemptId}`);
      return;
    }
    setExam(data.exam);
    // Randomize question order for the attempt (shuffled once on load).
    setQuestions(shuffle(data.questions || []));
    setDeadline(new Date(data.deadlineAt).getTime());
    setLoaded(true);
  }, [attemptId, router, toast]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => { if (active) load(); });
    return () => { active = false; };
  }, [load]);

  // --- countdown (display only; server is authoritative) ---
  const doSubmit = useCallback(async (auto = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/exams/attempts/${attemptId}/submit`, { method: "POST" });
      const data = await res.json();
      if (!res.ok && !auto) toast.error("Submit issue", data.error || "");
      router.replace(`/exams/result/${attemptId}`);
    } catch {
      if (!auto) toast.error("Network error", "Please try again.");
      submittedRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, router, toast]);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const left = deadline - Date.now();
      setRemaining(left);
      if (left <= 0) doSubmit(true); // auto-submit at deadline
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadline, doSubmit]);

  // --- answer saving ---
  async function persist(q, patch) {
    setSavingId(q.examQuestionId);
    try {
      const res = await fetch(`/api/exams/attempts/${attemptId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examQuestionId: q.examQuestionId, ...patch }),
      });
      if (!res.ok) {
        const data = await res.json();
        // Deadline passed -> server auto-submitted.
        if (/time is up/i.test(data.error || "")) {
          router.replace(`/exams/result/${attemptId}`);
          return false;
        }
        toast.warn("Save failed", data.error || "Will retry on next change.");
        return false;
      }
      return true;
    } catch {
      toast.warn("Offline?", "Your last answer may not be saved.");
      return false;
    } finally {
      setSavingId(null);
    }
  }

  function selectOption(optionId) {
    const q = questions[current];
    setQuestions((prev) => prev.map((x, i) => (i === current ? { ...x, selectedOptionId: optionId } : x)));
    persist(q, { selectedOptionId: optionId, markedForReview: q.markedForReview });
  }

  function toggleReview() {
    const q = questions[current];
    const next = !q.markedForReview;
    setQuestions((prev) => prev.map((x, i) => (i === current ? { ...x, markedForReview: next } : x)));
    persist(q, { selectedOptionId: q.selectedOptionId, markedForReview: next });
  }

  if (!loaded) {
    return <p className="mx-auto max-w-5xl px-6 py-16 text-center text-zinc-500">Loading exam…</p>;
  }

  const q = questions[current];
  const answered = questions.filter((x) => x.selectedOptionId).length;
  const marked = questions.filter((x) => x.markedForReview).length;
  const low = remaining <= 60 * 1000; // under 1 min

  const navState = (x) => {
    if (x.selectedOptionId && x.markedForReview) return "bg-violet-500 text-white";
    if (x.markedForReview) return "bg-amber-400 text-white";
    if (x.selectedOptionId) return "bg-emerald-500 text-white";
    return "bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300";
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-6">
      {/* Header bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-5 py-3 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div>
          <h1 className="text-lg font-bold text-zinc-900 dark:text-white">{exam.title}</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Question {current + 1} of {questions.length} · {answered} answered · {marked} marked
          </p>
        </div>
        <div className={`rounded-xl px-4 py-2 text-center font-mono text-lg font-bold tabular-nums ${low ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"}`}>
          {fmtRemaining(remaining)}
          <span className="ml-2 align-middle text-[10px] font-medium uppercase tracking-wide opacity-70">left</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_240px]">
        {/* Question panel */}
        <section className="min-w-0 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-medium text-zinc-900 dark:text-white">
              <span className="mr-2 text-zinc-400">Q{current + 1}.</span>{q.text}
            </p>
            {savingId === q.examQuestionId && <span className="shrink-0 text-xs text-zinc-400">saving…</span>}
          </div>

          <ul className="mt-5 space-y-2.5">
            {q.options.map((o, i) => {
              const picked = q.selectedOptionId === o.id;
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => selectOption(o.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      picked
                        ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : "border-zinc-200 text-zinc-700 hover:border-emerald-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800/60"
                    }`}
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${picked ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-300 text-zinc-500 dark:border-zinc-600"}`}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    {o.text}
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0} className="rounded-xl border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800/60">
                Previous
              </button>
              <button type="button" onClick={toggleReview} className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${q.markedForReview ? "border-amber-400 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300" : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300"}`}>
                {q.markedForReview ? "Unmark review" : "Mark for review"}
              </button>
            </div>
            {current < questions.length - 1 ? (
              <button type="button" onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                Save &amp; Next
              </button>
            ) : (
              <button type="button" onClick={() => setConfirmOpen(true)} className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                Submit exam
              </button>
            )}
          </div>
        </section>

        {/* Navigator */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-400">Questions</p>
            <p className="mb-3 text-[11px] text-zinc-400">Tap any number to jump there — answer in any order.</p>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((x, i) => (
                <button
                  key={x.examQuestionId}
                  type="button"
                  onClick={() => setCurrent(i)}
                  title={`Go to question ${i + 1}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold ring-offset-1 transition-all hover:ring-2 hover:ring-emerald-400 active:scale-95 ${navState(x)} ${i === current ? "ring-2 ring-zinc-900 dark:ring-white" : ""}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-4 space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-emerald-500" /> Answered</p>
              <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-amber-400" /> Marked</p>
              <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-violet-500" /> Answered + marked</p>
              <p className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-zinc-300 dark:bg-zinc-700" /> Not answered</p>
            </div>
            <button type="button" onClick={() => setConfirmOpen(true)} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
              Submit exam
            </button>
          </div>
        </aside>
      </div>

      {/* Submit confirm */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setConfirmOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Submit exam?</h3>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {answered} of {questions.length} answered{marked ? ` · ${marked} marked for review` : ""}. You can&apos;t change answers after submitting.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
                Keep working
              </button>
              <button type="button" onClick={() => doSubmit(false)} disabled={submitting} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
                {submitting ? "Submitting…" : "Submit now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
