"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./Toast";
import { SearchIcon, CloseIcon, ChevronIcon, ArrowRightIcon } from "./icons";

const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";
const labelCls = "mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

const DEFAULT_MARKS = 2;
const DEFAULT_TIME = 10; // seconds, per the wireframe note

const diffBadge = (d) =>
  d === "Hard"
    ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
    : d === "Medium"
    ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";

export function QuestionPaperGenerator() {
  const router = useRouter();
  const toast = useToast();

  // Question bank
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  // Per-question config for INCLUDED questions: questionId -> { marks, timeSeconds }
  const [included, setIncluded] = useState({});
  // Which questions are currently checked (for bulk Include/Exclude moves).
  const [checked, setChecked] = useState({}); // questionId -> true

  // Users to assign
  const [users, setUsers] = useState([]);
  const [assigned, setAssigned] = useState({}); // userId -> true
  const [usersOpen, setUsersOpen] = useState(false);

  // Exam settings
  const [title, setTitle] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("");
  const [passingMarks, setPassingMarks] = useState("");
  const [instructions, setInstructions] = useState("");

  // Import modals
  const [showManual, setShowManual] = useState(false);
  const [showJson, setShowJson] = useState(false);
  const [busySet, setBusySet] = useState(false);

  // loadQuestions(onlyIncludeIds?)
  //  - no arg (initial load): every question starts INCLUDED.
  //  - with a set/array of ids (after an import): ONLY those ids are INCLUDED;
  //    all other bank questions are moved to EXCLUDED. This makes a fresh JSON
  //    upload show only the newly-added questions in Included.
  const loadQuestions = useCallback(async (onlyIncludeIds = null) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      params.set("status", "Active");
      const res = await fetch(`/api/admin/exam/questions?${params.toString()}`);
      const data = await res.json();
      const list = res.ok ? data.questions || [] : [];

      if (onlyIncludeIds) {
        // After an import: show ONLY the just-uploaded questions in the grid —
        // no other bank questions appear (neither Included nor Excluded).
        const want = new Set(onlyIncludeIds);
        const scoped = list.filter((q) => want.has(q.id));
        setQuestions(scoped);
        const next = {};
        for (const q of scoped) next[q.id] = { marks: DEFAULT_MARKS, timeSeconds: DEFAULT_TIME };
        setIncluded(next);
      } else {
        setQuestions(list);
        // Initial behaviour: include everything (keeping any existing config).
        setIncluded((prev) => {
          const next = { ...prev };
          for (const q of list) {
            if (!next[q.id]) next[q.id] = { marks: DEFAULT_MARKS, timeSeconds: DEFAULT_TIME };
          }
          return next;
        });
      }
      if (!res.ok) toast.error("Couldn't load questions", data.error || "");
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setLoading(false);
    }
  }, [query, toast]);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/exam/users");
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        loadQuestions();
        loadUsers();
      }
    });
    return () => {
      active = false;
    };
  }, [loadQuestions, loadUsers]);

  // --- included / excluded helpers ---
  const isIncluded = (id) => !!included[id];
  const setField = (id, field, value) =>
    setIncluded((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const toggleCheck = (id) => setChecked((prev) => ({ ...prev, [id]: !prev[id] }));

  const includedList = questions.filter((q) => isIncluded(q.id));
  const excludedList = questions.filter((q) => !isIncluded(q.id));

  // Move all currently-checked questions into Included / Excluded.
  const moveChecked = (toIncluded) => {
    const ids = Object.keys(checked).filter((k) => checked[k]);
    if (ids.length === 0) return;
    setIncluded((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        if (toIncluded) next[id] = next[id] || { marks: DEFAULT_MARKS, timeSeconds: DEFAULT_TIME };
        else delete next[id];
      }
      return next;
    });
    setChecked({});
  };

  // Select-all / clear within a given list of questions.
  const selectAll = (list) => {
    setChecked((prev) => {
      const next = { ...prev };
      const allOn = list.every((q) => next[q.id]);
      for (const q of list) {
        if (allOn) delete next[q.id];
        else next[q.id] = true;
      }
      return next;
    });
  };

  const selectedIds = Object.keys(included);
  const totalMarks = selectedIds.reduce((s, id) => s + (Number(included[id]?.marks) || 0), 0);
  const totalTime = selectedIds.reduce((s, id) => s + (Number(included[id]?.timeSeconds) || 0), 0);

  // --- delete a question from the bank (force delete — removes it even if it's
  // used in an exam, detaching it from that exam) ---
  async function deleteQuestion(id) {
    if (!window.confirm("Delete this question permanently? If it's used in an exam, it will be removed from that exam too. This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/admin/exam/questions/${id}?force=1`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Can't delete", data.error || "Try again.");
        return;
      }
      toast.success("Question deleted", "");
      setIncluded((prev) => { const n = { ...prev }; delete n[id]; return n; });
      setChecked((prev) => { const n = { ...prev }; delete n[id]; return n; });
      loadQuestions();
    } catch {
      toast.error("Network error", "Please try again.");
    }
  }

  const assignedIds = Object.keys(assigned).filter((k) => assigned[k]);

  async function setExam() {
    if (title.trim().length < 3) return toast.warn("Enter an exam title.");
    if (selectedIds.length === 0) return toast.warn("Select at least one question.");
    if (assignedIds.length === 0) return toast.warn("Assign at least one user.");

    setBusySet(true);
    try {
      const payload = {
        title: title.trim(),
        instructions: instructions.trim() || undefined,
        startAt: startAt || undefined,
        endAt: endAt || undefined,
        durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
        passingMarks: passingMarks ? Number(passingMarks) : undefined,
        status: "Published",
        questions: selectedIds.map((id) => ({
          questionId: id,
          marks: Number(included[id].marks) || DEFAULT_MARKS,
          timeSeconds: Number(included[id].timeSeconds) || DEFAULT_TIME,
        })),
        studentIds: assignedIds,
      };
      const res = await fetch("/api/admin/exam/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't set exam", data.error || "Try again.");
        return;
      }
      toast.success("Exam set!", `${payload.questions.length} questions · ${assignedIds.length} students assigned.`);
      router.push("/admin/exams");
      router.refresh();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusySet(false);
    }
  }

  // After an import: show ONLY the newly-created questions in Included.
  // createdIds comes from the import API; if absent (e.g. manual add), fall back
  // to the default include-all behaviour.
  function afterImport(createdIds) {
    setShowManual(false);
    setShowJson(false);
    setChecked({}); // clear any stale checkbox selection
    loadQuestions(Array.isArray(createdIds) && createdIds.length ? createdIds : null);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_280px]">
      {/* Main column */}
      <div className="min-w-0 space-y-6">
        {/* Exam settings */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">Question paper generation</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls}>Exam title</label>
              <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Medical Coding — Entry Test" />
            </div>
            <div>
              <label className={labelCls}>Start time</label>
              <input type="datetime-local" className={inputCls} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>End time</label>
              <input type="datetime-local" className={inputCls} value={endAt} onChange={(e) => setEndAt(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Duration (min) — blank = auto from per-question time</label>
              <input type="number" min="1" className={inputCls} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} placeholder="auto" />
            </div>
            <div>
              <label className={labelCls}>Passing marks</label>
              <input type="number" min="0" className={inputCls} value={passingMarks} onChange={(e) => setPassingMarks(e.target.value)} placeholder="0" />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Instructions (shown to students before start)</label>
              <textarea rows={2} className={inputCls} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="Read each question carefully. One attempt." />
            </div>
          </div>
        </section>

        {/* Add questions */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setShowManual(true)} className="rounded-xl border border-indigo-300 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
                Add manually
              </button>
              <ExcelImport onDone={afterImport} toast={toast} />
              <button type="button" onClick={() => setShowJson(true)} className="rounded-xl border border-indigo-300 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
                Import JSON
              </button>
            </div>
            <a href="/api/admin/exam/template" className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
              Download sample Excel template
            </a>
          </div>

          {/* Search */}
          <div className="relative mt-4 w-full max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && loadQuestions()} placeholder="Search questions…" className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white" />
          </div>

          {/* Move controls */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => moveChecked(true)} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700">
              ← Include checked
            </button>
            <button type="button" onClick={() => moveChecked(false)} className="rounded-lg bg-zinc-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-600">
              Exclude checked →
            </button>
          </div>

          {loading ? (
            <p className="mt-4 rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">Loading questions…</p>
          ) : questions.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">No questions in the bank. Add some using the buttons above.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* INCLUDED */}
              <QuestionSection
                title="Included (in exam)"
                tone="emerald"
                list={includedList}
                checked={checked}
                onToggleCheck={toggleCheck}
                onSelectAll={() => selectAll(includedList)}
                included
                includedConfig={included}
                onField={setField}
                onDelete={deleteQuestion}
              />
              {/* EXCLUDED */}
              <QuestionSection
                title="Excluded (not in exam)"
                tone="zinc"
                list={excludedList}
                checked={checked}
                onToggleCheck={toggleCheck}
                onSelectAll={() => selectAll(excludedList)}
                included={false}
                onDelete={deleteQuestion}
              />
            </div>
          )}

          {selectedIds.length > 0 && (
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{includedList.length}</span> included · {totalMarks} marks · ~{Math.ceil(totalTime / 60)} min total
            </p>
          )}
        </section>

        {/* Assign users */}
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className={labelCls}>Assign to users (they can take this exam)</label>
          <div className="relative">
            <button type="button" onClick={() => setUsersOpen((v) => !v)} className="flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-700 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200">
              <span>{assignedIds.length ? `${assignedIds.length} user${assignedIds.length === 1 ? "" : "s"} selected` : "Select users…"}</span>
              <ChevronIcon open={usersOpen} />
            </button>
            {usersOpen && (
              <div className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-zinc-200 bg-white p-2 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
                {users.length === 0 ? (
                  <p className="p-3 text-sm text-zinc-500">No users found.</p>
                ) : (
                  users.map((u) => (
                    <label key={u.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                      <input type="checkbox" checked={!!assigned[u.id]} onChange={() => setAssigned((p) => ({ ...p, [u.id]: !p[u.id] }))} className="h-4 w-4 accent-indigo-600" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-zinc-800 dark:text-zinc-200">{u.name}</span>
                        <span className="block truncate text-xs text-zinc-400">{u.email} · {u.role}</span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            )}
          </div>
          {assignedIds.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {assignedIds.map((id) => {
                const u = users.find((x) => x.id === id);
                if (!u) return null;
                return (
                  <span key={id} className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {u.email}
                    <button type="button" onClick={() => setAssigned((p) => ({ ...p, [id]: false }))}>
                      <CloseIcon className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          )}
        </section>

        {/* Set Exam */}
        <div className="flex justify-end">
          <button type="button" onClick={setExam} disabled={busySet} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-indigo-700 active:scale-95 disabled:opacity-50">
            {busySet ? "Setting…" : "Set Exam"} <ArrowRightIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Instructions sidebar */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 text-sm dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <h3 className="mb-2 font-semibold text-indigo-700 dark:text-indigo-300">How it works</h3>
          <ul className="space-y-2 text-zinc-600 dark:text-zinc-400">
            <li>• Selected users can take this exam within the chosen start/end time.</li>
            <li>• Set <strong>marks</strong> and <strong>time (sec)</strong> per question (defaults: {DEFAULT_MARKS} marks, {DEFAULT_TIME}s).</li>
            <li>• Exam duration auto-sums from per-question time unless you set it.</li>
            <li>• Add questions by <strong>manual</strong>, <strong>Excel</strong>, or <strong>JSON</strong> — they land in the bank, then tick them here.</li>
            <li>• Click <strong>Set Exam</strong> to create it and assign the selected users.</li>
          </ul>
        </div>
      </aside>

      {showManual && <ManualAddModal onClose={() => setShowManual(false)} onSaved={afterImport} toast={toast} />}
      {showJson && <JsonAddModal onClose={() => setShowJson(false)} onImported={afterImport} toast={toast} />}
    </div>
  );
}

// --- Included/Excluded question section --------------------------------------
function QuestionSection({ title, tone, list, checked, onToggleCheck, onSelectAll, included, includedConfig, onField, onDelete }) {
  const allOn = list.length > 0 && list.every((q) => checked[q.id]);
  const headCls = tone === "emerald"
    ? "text-emerald-700 dark:text-emerald-300"
    : "text-zinc-500 dark:text-zinc-400";

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900">
        <span className={`text-xs font-semibold uppercase tracking-wide ${headCls}`}>
          {title} ({list.length})
        </span>
        <button type="button" onClick={onSelectAll} disabled={list.length === 0} className="text-xs font-medium text-indigo-600 hover:underline disabled:opacity-40 dark:text-indigo-400">
          {allOn ? "Clear all" : "Select all"}
        </button>
      </div>
      {list.length === 0 ? (
        <p className="p-6 text-center text-xs text-zinc-400">None</p>
      ) : (
        <ul className="max-h-[42vh] divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
          {list.map((q) => (
            <li key={q.id} className="flex items-start gap-2.5 p-3">
              <input type="checkbox" checked={!!checked[q.id]} onChange={() => onToggleCheck(q.id)} className="mt-1 h-4 w-4 accent-indigo-600" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-zinc-900 dark:text-white">{q.text}</p>
                  <button type="button" onClick={() => onDelete(q.id)} title="Delete question (after its exams finish)" className="shrink-0 rounded p-1 text-zinc-300 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-600 dark:hover:bg-rose-950/40">
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                  <span>{q.difficulty}</span>
                  {q.subject && <span>· {q.subject}</span>}
                  <span>· {(q.options || []).length} opts</span>
                </div>
                {included && includedConfig?.[q.id] && (
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs text-zinc-500">
                      Marks
                      <input type="number" min="1" value={includedConfig[q.id].marks} onChange={(e) => onField(q.id, "marks", e.target.value)} className="w-14 rounded-md border border-zinc-200 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white" />
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-zinc-500">
                      Time (sec)
                      <input type="number" min="0" value={includedConfig[q.id].timeSeconds} onChange={(e) => onField(q.id, "timeSeconds", e.target.value)} className="w-16 rounded-md border border-zinc-200 bg-white px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white" />
                    </label>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// --- Excel import (inline button + hidden file input) ----------------------
function ExcelImport({ onDone, toast }) {
  const [busy, setBusy] = useState(false);

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // reset so re-selecting the same file works
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/exam/questions/import-excel", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Excel import failed", data.error || "Try again.");
        return;
      }
      if (data.created > 0) toast.success(`Imported ${data.created}`, data.failed ? `${data.failed} failed.` : "");
      else toast.warn("Nothing imported", `${data.failed} row(s) had errors.`);
      onDone(data.createdIds);
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="cursor-pointer rounded-xl border border-indigo-300 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40">
      {busy ? "Importing…" : "Import Excel"}
      <input type="file" accept=".xlsx,.xls" onChange={onFile} className="hidden" disabled={busy} />
    </label>
  );
}

// --- Manual add (single question into the bank) ----------------------------
function ManualAddModal({ onClose, onSaved, toast }) {
  const [text, setText] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Easy");
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState([
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);
  const [busy, setBusy] = useState(false);

  const setOpt = (i, patch) => setOptions((p) => p.map((o, idx) => (idx === i ? { ...o, ...patch } : o)));
  const setCorrect = (i) => setOptions((p) => p.map((o, idx) => ({ ...o, isCorrect: idx === i })));

  async function save() {
    if (text.trim().length < 3) return toast.warn("Enter the question text.");
    const opts = options.map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })).filter((o) => o.text);
    if (opts.length < 2) return toast.warn("Add at least 2 options.");
    if (opts.filter((o) => o.isCorrect).length !== 1) return toast.warn("Mark exactly one correct option.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/exam/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), subject: subject.trim(), topic: topic.trim(), difficulty, explanation: explanation.trim(), options: opts }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error("Couldn't save", data.error || "Try again."); return; }
      toast.success("Question added", "");
      onSaved();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Add question manually" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label className={labelCls}>Question</label>
          <textarea rows={2} className={inputCls} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div><label className={labelCls}>Subject</label><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div><label className={labelCls}>Topic</label><input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} /></div>
          <div><label className={labelCls}>Difficulty</label><select className={inputCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}><option>Easy</option><option>Medium</option><option>Hard</option></select></div>
        </div>
        <div>
          <label className={labelCls}>Options (select correct)</label>
          <div className="space-y-2">
            {options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="mc" checked={o.isCorrect} onChange={() => setCorrect(i)} className="h-4 w-4 accent-indigo-600" />
                <input className={inputCls} value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} placeholder={`Option ${i + 1}`} />
              </div>
            ))}
          </div>
        </div>
        <div><label className={labelCls}>Explanation (optional)</label><textarea rows={2} className={inputCls} value={explanation} onChange={(e) => setExplanation(e.target.value)} /></div>
      </div>
      <ModalActions onClose={onClose} onConfirm={save} busy={busy} confirmLabel="Add question" />
    </ModalShell>
  );
}

// --- JSON add (bulk into the bank) -----------------------------------------
function JsonAddModal({ onClose, onImported, toast }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function run() {
    const raw = text.trim();
    if (!raw) return toast.warn("Paste some JSON first.");
    let parsed;
    try { parsed = JSON.parse(raw); } catch (e) { return toast.error("Invalid JSON", e.message); }
    setBusy(true); setResult(null);
    try {
      const res = await fetch("/api/admin/exam/questions/import", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) { toast.error("Import failed", data.error || "Try again."); return; }
      setResult(data);
      if (data.created > 0) { toast.success(`Imported ${data.created}`, data.failed ? `${data.failed} failed.` : ""); onImported(data.createdIds); }
      else toast.warn("Nothing imported", `${data.failed} row(s) had errors.`);
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ModalShell title="Import questions by JSON" onClose={onClose}>
      <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
        Paste a JSON array. Each needs <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">text</code> and <code className="rounded bg-zinc-100 px-1 text-xs dark:bg-zinc-800">options</code> (with isCorrect or a correct letter/number).
      </p>
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder='[{"text":"...","options":["A","B","C","D"],"correct":"A"}]' className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white" />
      {result && (
        <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-sm dark:border-zinc-800 dark:bg-zinc-950/50">
          <p className="font-semibold text-zinc-800 dark:text-zinc-200">Imported {result.created} of {result.total}{result.failed ? ` · ${result.failed} failed` : ""}</p>
          {result.errors?.length > 0 && (
            <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-rose-600 dark:text-rose-400">
              {result.errors.map((e, i) => <li key={i}>• {e}</li>)}
            </ul>
          )}
        </div>
      )}
      <ModalActions onClose={onClose} onConfirm={run} busy={busy} confirmLabel="Import" />
    </ModalShell>
  );
}

// --- shared modal chrome ---------------------------------------------------
function ModalShell({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ onClose, onConfirm, busy, confirmLabel }) {
  return (
    <div className="mt-6 flex items-center justify-end gap-3">
      <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">Cancel</button>
      <button type="button" onClick={onConfirm} disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
        {busy ? "Working…" : confirmLabel}
      </button>
    </div>
  );
}
