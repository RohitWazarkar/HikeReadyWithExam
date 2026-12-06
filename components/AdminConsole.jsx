"use client";

import { useState } from "react";
import { useToast } from "./Toast";
import { SearchIcon, LayersIcon } from "./icons";

const EXAMPLES = [
  "users limit 20",
  "users where role=Admin",
  "questions where status=Published limit 50",
  "categories",
  "topics where categoryId=cat_medcoding",
  "domains",
];

function cellText(v) {
  if (v === null || v === undefined) return "—";
  if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
  if (typeof v === "object") return JSON.stringify(v);
  if (typeof v === "boolean") return v ? "true" : "false";
  const s = String(v);
  return s.length > 140 ? s.slice(0, 140) + "…" : s;
}

export function AdminConsole({ collections = [] }) {
  const toast = useToast();
  const [q, setQ] = useState("users limit 20");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { collection, columns, rows, total, count }
  const [error, setError] = useState(null);

  async function run(query = q) {
    const text = (query || "").trim();
    if (!text) return toast.warn("Enter a query.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Query failed.");
        setResult(null);
        return;
      }
      setResult(data);
    } catch {
      setError("Network error. Please try again.");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_220px]">
      {/* Main: query + results */}
      <div className="min-w-0">
        {/* Query area */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <label className="mb-2 block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            Query
          </label>
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) run();
            }}
            rows={3}
            spellCheck={false}
            placeholder="e.g. users where role=Admin limit 20"
            className="w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 font-mono text-sm text-zinc-900 outline-none focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              Syntax: <code className="text-zinc-500 dark:text-zinc-400">table [where key=value, ...] [limit N]</code> · read-only · Ctrl/⌘+Enter to run
            </p>
            <button
              type="button"
              onClick={() => run()}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
            >
              <SearchIcon className="h-4 w-4" />
              {busy ? "Running…" : "Run query"}
            </button>
          </div>

          {/* Example chips */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => { setQ(ex); run(ex); }}
                className="rounded-full border border-zinc-200 px-2.5 py-1 font-mono text-[11px] text-zinc-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-700"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>

        {/* Result meta */}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {result && !error && (
          <div className="mt-4">
            <p className="mb-2 text-sm text-zinc-500 dark:text-zinc-400">
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">{result.collection}</span>
              {" · "}showing {result.count} of {result.total} rows · {result.columns.length} columns
            </p>

            {result.rows.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700">
                No rows matched.
              </div>
            ) : (
              <div className="overflow-auto rounded-2xl border border-zinc-200 dark:border-zinc-800" style={{ maxHeight: "60vh" }}>
                <table className="w-full min-w-max text-left text-sm">
                  <thead className="sticky top-0 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                    <tr>
                      <th className="border-b border-zinc-200 px-3 py-2 font-semibold dark:border-zinc-800">#</th>
                      {result.columns.map((c) => (
                        <th key={c} className="border-b border-zinc-200 px-3 py-2 font-semibold dark:border-zinc-800">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {result.rows.map((row, i) => (
                      <tr key={row.id || i} className="bg-white hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900/60">
                        <td className="px-3 py-2 text-xs text-zinc-400">{i + 1}</td>
                        {result.columns.map((c) => (
                          <td key={c} className="max-w-xs truncate px-3 py-2 text-zinc-700 dark:text-zinc-300" title={cellText(row[c])}>
                            {cellText(row[c])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sidebar: table names for reference */}
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <LayersIcon className="h-3.5 w-3.5" /> Tables
          </p>
          <ul className="space-y-0.5">
            {collections.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => { setQ(`${name} limit 20`); run(`${name} limit 20`); }}
                  className={`w-full truncate rounded-lg px-2.5 py-1.5 text-left font-mono text-sm transition-colors ${
                    result?.collection === name
                      ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                      : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                  }`}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
