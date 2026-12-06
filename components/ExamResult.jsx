"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useToast } from "./Toast";
import { SuccessIcon, WarnIcon, ArrowRightIcon, MailIcon, UserIcon, FileTextIcon } from "./icons";

// Build a clean, black-and-white, print-ready HTML report and open it in a new
// window with the print dialog (user chooses "Save as PDF"). No dependency.
function buildReportHtml(r, review) {
  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

  const statusLabel = r.passed == null ? "Submitted" : r.passed ? "PASSED" : "NOT PASSED";
  const submitted = r.submittedAt ? new Date(r.submittedAt).toLocaleString() : "—";
  const generated = new Date().toLocaleString();

  const reviewRows = (review || [])
    .map((item) => {
      const opts = item.options
        .map((o) => {
          const chosen = item.selectedOptionId === o.id;
          const mark = o.isCorrect ? " [correct]" : chosen ? " [your answer]" : "";
          return `<li style="${o.isCorrect ? "font-weight:700;" : chosen ? "text-decoration:underline;" : ""}">${esc(o.text)}${mark}</li>`;
        })
        .join("");
      const verdict =
        item.isCorrect === true ? "Correct" : item.isCorrect === false ? "Incorrect" : "Unanswered";
      return `
        <div class="q">
          <p class="qt"><strong>Q${item.order}.</strong> ${esc(item.text)}
            <span class="qm">(${item.marksAwarded}/${item.marks}) — ${verdict}</span>
          </p>
          <ol type="A" class="opts">${opts}</ol>
          ${item.explanation ? `<p class="exp"><em>Why:</em> ${esc(item.explanation)}</p>` : ""}
        </div>`;
    })
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8"><title>Exam Report — ${esc(r.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: Georgia, 'Times New Roman', serif; color: #000; background: #fff; margin: 0; padding: 32px; font-size: 13px; line-height: 1.5; }
    .sheet { max-width: 720px; margin: 0 auto; }
    .hd { text-align: center; border-bottom: 2px solid #000; padding-bottom: 14px; margin-bottom: 20px; }
    .hd h1 { margin: 0; font-size: 20px; letter-spacing: 1px; }
    .hd .sub { font-size: 12px; margin-top: 4px; color: #333; }
    .title { text-align: center; font-size: 16px; font-weight: 700; margin: 6px 0 16px; }
    .score { text-align: center; margin: 16px 0 20px; }
    .score .big { font-size: 34px; font-weight: 700; }
    .score .pct { font-size: 16px; margin-top: 2px; }
    .status { display: inline-block; border: 2px solid #000; padding: 3px 14px; font-weight: 700; letter-spacing: 1px; margin-top: 8px; }
    table.meta { width: 100%; border-collapse: collapse; margin: 16px 0; }
    table.meta td { border: 1px solid #000; padding: 7px 10px; }
    table.meta td.k { width: 45%; font-weight: 700; background: #f0f0f0; }
    table.stats { width: 100%; border-collapse: collapse; margin: 14px 0; text-align: center; }
    table.stats th, table.stats td { border: 1px solid #000; padding: 8px; }
    table.stats th { background: #f0f0f0; }
    h2.sec { font-size: 14px; border-bottom: 1px solid #000; padding-bottom: 4px; margin: 26px 0 12px; }
    .q { margin: 0 0 14px; padding-bottom: 10px; border-bottom: 1px dashed #999; page-break-inside: avoid; }
    .qt { margin: 0 0 6px; }
    .qm { font-weight: 400; font-size: 11px; color: #333; }
    .opts { margin: 4px 0 4px 18px; padding: 0; }
    .opts li { margin: 2px 0; }
    .exp { margin: 6px 0 0; font-size: 12px; color: #222; }
    .ft { margin-top: 28px; border-top: 1px solid #000; padding-top: 10px; text-align: center; font-size: 11px; color: #333; }
    @media print { body { padding: 0; } @page { margin: 18mm; } }
  </style></head>
  <body><div class="sheet">
    <div class="hd">
      <h1>HIKEREADY</h1>
      <div class="sub">Examination Result Report</div>
    </div>
    <div class="title">${esc(r.title)}</div>
    <div class="score">
      <div class="big">${r.score} / ${r.totalMarks}</div>
      <div class="pct">${r.percentage}%</div>
      <div class="status">${statusLabel}</div>
    </div>
    <table class="meta">
      <tr><td class="k">Total Marks</td><td>${r.totalMarks}</td></tr>
      <tr><td class="k">Marks Obtained</td><td>${r.score}</td></tr>
      <tr><td class="k">Percentage</td><td>${r.percentage}%</td></tr>
      ${r.passed != null ? `<tr><td class="k">Passing Marks</td><td>${r.passingMarks}</td></tr>` : ""}
      ${r.passed != null ? `<tr><td class="k">Result</td><td>${r.passed ? "Pass" : "Fail"}</td></tr>` : ""}
      <tr><td class="k">Submitted On</td><td>${esc(submitted)}</td></tr>
    </table>
    <table class="stats">
      <tr><th>Correct</th><th>Incorrect</th><th>Unanswered</th></tr>
      <tr><td>${r.correctCount ?? 0}</td><td>${r.incorrectCount ?? 0}</td><td>${r.unansweredCount ?? 0}</td></tr>
    </table>
    ${review && review.length ? `<h2 class="sec">Answer Review</h2>${reviewRows}` : ""}
    <div class="ft">Generated ${esc(generated)} · HikeReady · This is a system-generated report.</div>
  </div></body></html>`;
}

function downloadReport(r, review) {
  const html = buildReportHtml(r, review);
  const w = window.open("", "_blank");
  if (!w) {
    // Popup blocked — fall back to a downloadable .html the user can print.
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `exam-report-${(r.title || "result").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
  // Give the new window a tick to render before invoking print.
  w.onload = () => {
    w.focus();
    w.print();
  };
  // Fallback if onload doesn't fire.
  setTimeout(() => {
    try { w.focus(); w.print(); } catch { /* ignore */ }
  }, 500);
}

export function ExamResult({ attemptId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(async () => {
      try {
        const res = await fetch(`/api/exams/attempts/${attemptId}/result`);
        const d = await res.json();
        if (active) setData(res.ok ? d : { error: d.error });
      } catch {
        if (active) setData({ error: "Network error." });
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => { active = false; };
  }, [attemptId]);

  if (loading) return <p className="mx-auto max-w-3xl px-6 py-16 text-center text-zinc-500">Loading result…</p>;
  if (!data || data.error) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <p className="text-zinc-500">{data?.error || "Result not found."}</p>
        <Link href="/exams" className="mt-4 inline-block text-emerald-600 hover:underline">Back to my exams</Link>
      </div>
    );
  }

  // Submitted but not released yet (policy).
  if (!data.released) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
          <SuccessIcon className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-zinc-900 dark:text-white">Submitted successfully</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          {data.reason === "not_submitted"
            ? "This attempt isn't submitted yet."
            : "Your response is recorded. Results will be available later per the exam's policy."}
        </p>
        <Link href="/exams" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
          Back to my exams <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  const r = data.result;
  const passed = r.passed;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/exams" className="hover:text-emerald-600 dark:hover:text-emerald-400">My Exams</Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">Result</span>
      </nav>

      {/* Score card */}
      <div className={`animate-in rounded-2xl border p-6 text-center ${passed ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/20" : "border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20"}`}>
        <span className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${passed ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-900 dark:text-emerald-300" : "bg-amber-100 text-amber-600 dark:bg-amber-900 dark:text-amber-300"}`}>
          {passed ? <SuccessIcon className="h-8 w-8" /> : <WarnIcon className="h-8 w-8" />}
        </span>
        <p className="mt-3 text-sm font-medium text-zinc-500 dark:text-zinc-400">{r.title}</p>
        <h1 className="mt-1 text-4xl font-bold text-zinc-900 dark:text-white">
          {r.score}<span className="text-2xl text-zinc-400"> / {r.totalMarks}</span>
        </h1>
        <p className="mt-1 text-lg font-semibold text-zinc-700 dark:text-zinc-300">{r.percentage}%</p>
        {passed != null && (
          <span className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-semibold ${passed ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}`}>
            {passed ? "Passed" : "Not passed"} (pass mark: {r.passingMarks})
          </span>
        )}
        <div className="mt-5 grid grid-cols-3 gap-3 text-sm">
          <Stat label="Correct" value={r.correctCount} tone="emerald" />
          <Stat label="Incorrect" value={r.incorrectCount} tone="rose" />
          <Stat label="Unanswered" value={r.unansweredCount} tone="zinc" />
        </div>
      </div>

      {/* Send to mail */}
      <SendResultCard attemptId={attemptId} />

      {/* Answer review */}
      {data.review && (
        <section className="mt-8">
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">Answer review</h2>
          <ul className="space-y-4">
            {data.review.map((item) => (
              <li key={item.order} className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <p className="font-medium text-zinc-900 dark:text-white">
                  <span className="mr-2 text-zinc-400">Q{item.order}.</span>{item.text}
                  <span className="ml-2 text-xs text-zinc-400">({item.marksAwarded} / {item.marks})</span>
                </p>
                <ul className="mt-3 space-y-1.5">
                  {item.options.map((o) => {
                    const chosen = item.selectedOptionId === o.id;
                    const correct = o.isCorrect;
                    return (
                      <li key={o.id} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                        correct ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                        : chosen ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                        : "text-zinc-600 dark:text-zinc-400"
                      }`}>
                        <span className="min-w-0 flex-1">{o.text}</span>
                        {correct && <span className="shrink-0 text-xs font-semibold">✓ correct</span>}
                        {chosen && !correct && <span className="shrink-0 text-xs font-semibold">your answer</span>}
                      </li>
                    );
                  })}
                </ul>
                {item.explanation && (
                  <p className="mt-3 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-600 dark:bg-zinc-950/50 dark:text-zinc-400">
                    <strong>Why:</strong> {item.explanation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => downloadReport(r, data.review)}
          className="inline-flex items-center gap-2 rounded-xl bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-900 dark:bg-zinc-700 dark:hover:bg-zinc-600"
        >
          <FileTextIcon className="h-4 w-4" /> Download report (PDF)
        </button>
        <Link href="/exams" className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-semibold text-zinc-600 hover:border-emerald-400 hover:text-emerald-700 dark:border-zinc-700 dark:text-zinc-300">
          Back to my exams
        </Link>
      </div>
    </main>
  );
}

function Stat({ label, value, tone }) {
  const cls = {
    emerald: "text-emerald-600 dark:text-emerald-400",
    rose: "text-rose-600 dark:text-rose-400",
    zinc: "text-zinc-500 dark:text-zinc-400",
  }[tone];
  return (
    <div className="rounded-xl border border-zinc-200 bg-white py-3 dark:border-zinc-800 dark:bg-zinc-900">
      <p className={`text-2xl font-bold ${cls}`}>{value ?? 0}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
    </div>
  );
}

// "Send to mail" — opens a Self / Other chooser; Other reveals an email input.
function SendResultCard({ attemptId }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState(null); // null | "other"
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(target, toEmail) {
    setBusy(true);
    try {
      const res = await fetch(`/api/exams/attempts/${attemptId}/email-result`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, email: toEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't send", data.error || "Try again.");
        return;
      }
      toast.success("Summary emailed", `Sent to ${data.sentTo}.`);
      setOpen(false);
      setMode(null);
      setEmail("");
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function sendOther() {
    const e = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return toast.warn("Enter a valid email.");
    send("other", e);
  }

  if (!open) {
    return (
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 px-5 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
        >
          <MailIcon className="h-4 w-4" /> Send to mail
        </button>
      </div>
    );
  }

  return (
    <div className="animate-in mt-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-white">
          <MailIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Email this summary
        </p>
        <button type="button" onClick={() => { setOpen(false); setMode(null); }} className="text-sm text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
          Cancel
        </button>
      </div>

      {mode !== "other" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => send("self")}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            <UserIcon className="h-4 w-4" /> {busy ? "Sending…" : "Send to myself"}
          </button>
          <button
            type="button"
            onClick={() => setMode("other")}
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200"
          >
            <MailIcon className="h-4 w-4" /> Send to other email
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendOther()}
            placeholder="recipient@example.com"
            autoFocus
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
          <button
            type="button"
            onClick={sendOther}
            disabled={busy}
            className="shrink-0 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
      )}
    </div>
  );
}
