"use client";

import { useState, useEffect, useCallback } from "react";
import { useToast } from "./Toast";
import { SearchIcon, CloseIcon, HelpIcon } from "./icons";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";
const labelCls = "mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

const diffBadge = (d) =>
  d === "Hard"
    ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
    : d === "Medium"
    ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";

const emptyForm = () => ({
  text: "",
  subject: "",
  topic: "",
  difficulty: "Easy",
  explanation: "",
  options: [
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ],
});

export function ExamQuestionBank() {
  const toast = useToast();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [diff, setDiff] = useState("");
  const [editing, setEditing] = useState(null); // form object (new or existing)
  const [importing, setImporting] = useState(false); // JSON import modal open
  const [checked, setChecked] = useState({}); // id -> true (for bulk delete)
  const [deleting, setDeleting] = useState(false);
  const [batchKey, setBatchKey] = useState(""); // selected upload-batch filter ("" = all)

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (diff) params.set("difficulty", diff);
      const res = await fetch(`/api/admin/exam/questions?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't load questions", data.error || "Try again.");
        setQuestions([]);
      } else {
        setQuestions(data.questions || []);
      }
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setLoading(false);
    }
  }, [query, diff, toast]);

  useEffect(() => {
    // Defer to a microtask so the first state update isn't synchronous within
    // the effect body (satisfies react-hooks/set-state-in-effect).
    let active = true;
    Promise.resolve().then(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  function startNew() {
    setEditing({ ...emptyForm(), _id: null });
  }
  function startEdit(q) {
    setEditing({
      _id: q.id,
      text: q.text,
      subject: q.subject || "",
      topic: q.topic || "",
      difficulty: q.difficulty,
      explanation: q.explanation || "",
      options: (q.options || []).map((o) => ({ text: o.text, isCorrect: o.isCorrect })),
    });
  }

  // --- upload batches ---
  // Questions imported together get near-identical createdAt timestamps. Cluster
  // questions whose createdAt fall within a 15s window into one "batch", newest
  // first. Each batch gets a key (its earliest timestamp) + a readable label.
  const BATCH_WINDOW_MS = 15000;
  const batches = (() => {
    const withTime = questions
      .map((q) => ({ id: q.id, t: q.createdAt ? new Date(q.createdAt).getTime() : 0 }))
      .filter((x) => x.t > 0)
      .sort((a, b) => b.t - a.t); // newest first
    const out = [];
    for (const item of withTime) {
      const last = out[out.length - 1];
      if (last && Math.abs(last.anchor - item.t) <= BATCH_WINDOW_MS) {
        last.ids.push(item.id);
        last.anchor = item.t; // slide anchor so a long run stays one batch
      } else {
        out.push({ key: String(item.t), anchor: item.t, firstT: item.t, ids: [item.id] });
      }
    }
    return out.map((b) => ({
      key: b.key,
      count: b.ids.length,
      ids: b.ids,
      label: `${new Date(b.firstT).toLocaleString()} · ${b.ids.length} question${b.ids.length === 1 ? "" : "s"}`,
    }));
  })();

  const activeBatch = batches.find((b) => b.key === batchKey) || null;

  // --- selection + bulk delete ---
  // The list shown respects the selected batch (if any).
  const visibleQuestions = activeBatch
    ? questions.filter((q) => activeBatch.ids.includes(q.id))
    : questions;

  const checkedIds = visibleQuestions.filter((q) => checked[q.id]).map((q) => q.id);
  const allChecked = visibleQuestions.length > 0 && visibleQuestions.every((q) => checked[q.id]);
  const toggleOne = (id) => setChecked((p) => ({ ...p, [id]: !p[id] }));
  const toggleAll = () =>
    setChecked(() => {
      if (allChecked) return {};
      const next = {};
      for (const q of visibleQuestions) next[q.id] = true;
      return next;
    });

  // Delete a set of question ids via the hard-delete API; report a summary.
  async function deleteIds(ids, label) {
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} question${ids.length === 1 ? "" : "s"}? ${label}\n\nIf any are used in an exam, they'll be removed from it too. This cannot be undone.`)) return;
    setDeleting(true);
    let ok = 0;
    const errors = [];
    try {
      for (const id of ids) {
        try {
          // force=1: bulk delete removes the question even if it's in an exam
          // (also detaches its exam links + answers).
          const res = await fetch(`/api/admin/exam/questions/${id}?force=1`, { method: "DELETE" });
          const data = await res.json();
          if (res.ok) ok += 1;
          else errors.push(data.error || "failed");
        } catch {
          errors.push("network error");
        }
      }
      if (ok > 0) toast.success(`Deleted ${ok} question${ok === 1 ? "" : "s"}`, errors.length ? `${errors.length} couldn't be deleted.` : "");
      if (ok === 0 && errors.length) toast.error("Nothing deleted", errors[0]);
      setChecked({});
      setBatchKey(""); // reset batch filter (the batch may no longer exist)
      load();
    } finally {
      setDeleting(false);
    }
  }

  const deleteSelected = () => deleteIds(checkedIds, "Selected only.");
  const deleteAll = () => deleteIds(visibleQuestions.map((q) => q.id), "This deletes every question shown.");
  // Delete an entire upload batch at once.
  const deleteBatch = () => {
    if (!activeBatch) return;
    deleteIds(activeBatch.ids, `Entire batch: ${activeBatch.label}.`);
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64 max-w-full">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              placeholder="Search question text…"
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
          </div>
          <select value={diff} onChange={(e) => setDiff(e.target.value)} className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white">
            <option value="">All difficulty</option>
            {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          {/* Upload-batch filter: newest batch first; empties when none remain. */}
          <select
            value={batchKey}
            onChange={(e) => { setBatchKey(e.target.value); setChecked({}); }}
            title="Filter by upload batch"
            className="max-w-[18rem] rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          >
            <option value="">{batches.length ? "All batches" : "No batches"}</option>
            {batches.map((b) => (
              <option key={b.key} value={b.key}>{b.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          {activeBatch && (
            <button
              type="button"
              onClick={deleteBatch}
              disabled={deleting}
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
            >
              Delete this batch ({activeBatch.count})
            </button>
          )}
          {!activeBatch && questions.length > 0 && (
            <button
              type="button"
              onClick={deleteAll}
              disabled={deleting}
              className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              Delete all
            </button>
          )}
          <button
            type="button"
            onClick={() => setImporting(true)}
            className="rounded-xl border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40"
          >
            Add by JSON
          </button>
          <button
            type="button"
            onClick={startNew}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            + New question
          </button>
        </div>
      </div>

      {/* Bulk selection bar */}
      {visibleQuestions.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
          <label className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <input type="checkbox" checked={allChecked} onChange={toggleAll} className="h-4 w-4 accent-rose-600" />
            Select all ({visibleQuestions.length}){activeBatch ? " in batch" : ""}
          </label>
          <div className="flex items-center gap-3">
            {checkedIds.length > 0 && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">{checkedIds.length} selected</span>
            )}
            <button
              type="button"
              onClick={deleteSelected}
              disabled={deleting || checkedIds.length === 0}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-40"
            >
              {deleting ? "Deleting…" : "Delete selected"}
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Loading…
        </div>
      ) : visibleQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
          {activeBatch ? "This batch is now empty." : "No questions yet. Click “New question” to add one."}
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleQuestions.map((q) => (
            <li
              key={q.id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={!!checked[q.id]}
                  onChange={() => toggleOne(q.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-rose-600"
                  aria-label="Select for deletion"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-zinc-900 dark:text-white">{q.text}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                    <span className={`rounded-full px-2 py-0.5 font-semibold ${diffBadge(q.difficulty)}`}>{q.difficulty}</span>
                    {q.subject && <span>· {q.subject}</span>}
                    {q.topic && <span>· {q.topic}</span>}
                    {q.status === "Archived" && <span className="text-rose-500">· Archived</span>}
                    <span>· {(q.options || []).length} options</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => startEdit(q)}
                  className="shrink-0 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-300"
                >
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <QuestionModal
          form={editing}
          setForm={setEditing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); }}
          toast={toast}
        />
      )}

      {importing && (
        <JsonImportModal
          onClose={() => setImporting(false)}
          onImported={() => load()}
          toast={toast}
        />
      )}
    </div>
  );
}

const SAMPLE_JSON = `[
  {
    "text": "What does ICD stand for?",
    "subject": "Medical Coding",
    "topic": "ICD-10-CM",
    "difficulty": "Easy",
    "explanation": "ICD = International Classification of Diseases.",
    "options": [
      { "text": "International Classification of Diseases", "isCorrect": true },
      { "text": "International Coding Department" },
      { "text": "Indian Classification of Diagnosis" },
      { "text": "Internal Clinical Documentation" }
    ]
  },
  {
    "text": "Which code set is used for procedures?",
    "difficulty": "Medium",
    "options": ["ICD-10-CM", "CPT", "HCPCS", "SNOMED"],
    "correct": "B"
  }
]`;

function JsonImportModal({ onClose, onImported, toast }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function run() {
    const raw = text.trim();
    if (!raw) return toast.warn("Paste some JSON first.");
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return toast.error("Invalid JSON", e.message);
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/exam/questions/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Import failed", data.error || "Try again.");
        return;
      }
      setResult(data);
      if (data.created > 0) {
        toast.success(`Imported ${data.created} question${data.created === 1 ? "" : "s"}`, data.failed ? `${data.failed} failed.` : "");
        onImported();
      } else {
        toast.warn("Nothing imported", `${data.failed} row(s) had errors.`);
      }
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Add questions by JSON</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
          Paste a JSON array of questions. Each needs <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">text</code> and{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">options</code>. Mark the correct option either with{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">isCorrect: true</code> or a{" "}
          <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">correct</code> letter/number.
        </p>

        <textarea
          rows={12}
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          placeholder={SAMPLE_JSON}
          className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
        />

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setText(SAMPLE_JSON)}
            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400"
          >
            Insert sample
          </button>
          <button
            type="button"
            onClick={() => setText("")}
            className="rounded-lg border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-500 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-400"
          >
            Clear
          </button>
        </div>

        {/* Import summary */}
        {result && (
          <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
            <p className="font-semibold text-zinc-800 dark:text-zinc-200">
              Imported {result.created} of {result.total}
              {result.failed ? ` · ${result.failed} failed` : ""}
            </p>
            {result.errors?.length > 0 && (
              <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-rose-600 dark:text-rose-400">
                {result.errors.map((e, i) => (
                  <li key={i}>• {e}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
            Close
          </button>
          <button type="button" onClick={run} disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
            {busy ? "Importing…" : "Import"}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuestionModal({ form, setForm, onClose, onSaved, toast }) {
  const [busy, setBusy] = useState(false);
  const isEdit = !!form._id;
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const setOption = (i, patch) =>
    setForm((p) => ({
      ...p,
      options: p.options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)),
    }));
  const setCorrect = (i) =>
    setForm((p) => ({
      ...p,
      options: p.options.map((o, idx) => ({ ...o, isCorrect: idx === i })),
    }));
  const addOption = () => setForm((p) => ({ ...p, options: [...p.options, { text: "", isCorrect: false }] }));
  const removeOption = (i) =>
    setForm((p) => {
      const options = p.options.filter((_, idx) => idx !== i);
      // Ensure something stays correct.
      if (!options.some((o) => o.isCorrect) && options.length) options[0].isCorrect = true;
      return { ...p, options };
    });

  async function save() {
    if (form.text.trim().length < 3) return toast.warn("Enter the question text.");
    const opts = form.options.map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })).filter((o) => o.text);
    if (opts.length < 2) return toast.warn("Add at least 2 options.");
    if (opts.filter((o) => o.isCorrect).length !== 1) return toast.warn("Mark exactly one correct option.");

    setBusy(true);
    try {
      const payload = {
        text: form.text.trim(),
        subject: form.subject.trim(),
        topic: form.topic.trim(),
        difficulty: form.difficulty,
        explanation: form.explanation.trim(),
        options: opts,
      };
      const url = isEdit ? `/api/admin/exam/questions/${form._id}` : "/api/admin/exam/questions";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't save", data.error || "Try again.");
        return;
      }
      toast.success(isEdit ? "Question updated" : "Question added", "");
      onSaved();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <HelpIcon className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{isEdit ? "Edit question" : "New question"}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className={labelCls}>Question</label>
            <textarea rows={2} className={inputCls} value={form.text} onChange={(e) => set("text", e.target.value)} placeholder="e.g. What does ICD stand for?" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>Subject</label>
              <input className={inputCls} value={form.subject} onChange={(e) => set("subject", e.target.value)} placeholder="Medical Coding" />
            </div>
            <div>
              <label className={labelCls}>Topic</label>
              <input className={inputCls} value={form.topic} onChange={(e) => set("topic", e.target.value)} placeholder="ICD-10-CM" />
            </div>
            <div>
              <label className={labelCls}>Difficulty</label>
              <select className={inputCls} value={form.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Options (select the correct one)</label>
            <div className="space-y-2">
              {form.options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct"
                    checked={o.isCorrect}
                    onChange={() => setCorrect(i)}
                    className="h-4 w-4 accent-indigo-600"
                    title="Mark as correct"
                  />
                  <input
                    className={inputCls}
                    value={o.text}
                    onChange={(e) => setOption(i, { text: e.target.value })}
                    placeholder={`Option ${i + 1}`}
                  />
                  {form.options.length > 2 && (
                    <button type="button" onClick={() => removeOption(i)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800">
                      <CloseIcon className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {form.options.length < 6 && (
              <button type="button" onClick={addOption} className="mt-2 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                + Add option
              </button>
            )}
          </div>

          <div>
            <label className={labelCls}>Explanation (optional, shown after submission)</label>
            <textarea rows={2} className={inputCls} value={form.explanation} onChange={(e) => set("explanation", e.target.value)} placeholder="Why the correct answer is correct." />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">Cancel</button>
          <button type="button" onClick={save} disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
            {busy ? "Saving…" : isEdit ? "Save changes" : "Add question"}
          </button>
        </div>
      </div>
    </div>
  );
}
