"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "./Toast";
import { SearchIcon, CloseIcon, UserIcon } from "./icons";

const ROLES = ["Learner", "Pro", "Admin"];
const EXPERIENCE = ["Beginner", "Intermediate", "Advanced"];
const STATUSES = ["Student", "Fresher", "Working", "CareerSwitcher"];

const inputCls =
  "w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none transition-colors focus:border-indigo-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";
const labelCls = "mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400";

const roleBadge = (role) =>
  role === "Admin"
    ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
    : role === "Pro"
    ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";

export function AdminUsers({ initialUsers }) {
  const router = useRouter();
  const toast = useToast();
  const [users, setUsers] = useState(initialUsers || []);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null); // the user being edited

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.domain || "").toLowerCase().includes(q) ||
      (u.role || "").toLowerCase().includes(q)
    );
  });

  function onSaved(updated) {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    setEditing(null);
    router.refresh();
  }

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, domain, role…"
            className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          />
        </div>
        <span className="text-sm text-zinc-500 dark:text-zinc-400">
          {filtered.length} of {users.length} users
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Domain</th>
              <th className="px-4 py-3 font-semibold">Subjects</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filtered.map((u) => (
              <tr key={u.id} className="bg-white hover:bg-zinc-50 dark:bg-zinc-950 dark:hover:bg-zinc-900/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {(u.name || "?").charAt(0).toUpperCase()}
                    </span>
                    <span className="font-medium text-zinc-900 dark:text-white">{u.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{u.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${roleBadge(u.role)}`}>
                    {u.role || "Learner"}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">{u.domain || "—"}</td>
                <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">
                  {(u.subjects || []).length
                    ? `${(u.subjects || []).length} selected`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => setEditing(u)}
                    className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 transition-colors hover:border-indigo-400 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-indigo-700"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zinc-500 dark:text-zinc-400">
                  No users match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditModal
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={onSaved}
          toast={toast}
        />
      )}
    </div>
  );
}

function EditModal({ user, onClose, onSaved, toast }) {
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    role: user.role || "Learner",
    domain: user.domain || "",
    experienceLevel: user.experienceLevel || "Beginner",
    currentStatus: user.currentStatus || "",
    institute: user.institute || "",
    fieldOfStudy: user.fieldOfStudy || "",
    city: user.city || "",
    state: user.state || "",
    country: user.country || "",
    subjects: (user.subjects || []).join(", "),
    interests: (user.interests || []).join(", "),
    password: "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  async function save() {
    setBusy(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        role: form.role,
        domain: form.domain,
        experienceLevel: form.experienceLevel,
        currentStatus: form.currentStatus || undefined,
        institute: form.institute,
        fieldOfStudy: form.fieldOfStudy,
        city: form.city,
        state: form.state,
        country: form.country,
        subjects: form.subjects.split(",").map((s) => s.trim()).filter(Boolean),
        interests: form.interests.split(",").map((s) => s.trim()).filter(Boolean),
      };
      if (form.password.trim()) payload.password = form.password.trim();

      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't save", data.error || "Try again.");
        return;
      }
      toast.success("User updated", `${data.user.name} saved.`);
      onSaved(data.user);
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
              <UserIcon className="h-5 w-5" />
            </span>
            <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Edit user</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Name</label>
            <input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input className={inputCls} value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Role</label>
            <select className={inputCls} value={form.role} onChange={(e) => set("role", e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Domain (slug)</label>
            <input className={inputCls} value={form.domain} onChange={(e) => set("domain", e.target.value)} placeholder="it / medical-coding" />
          </div>
          <div>
            <label className={labelCls}>Experience</label>
            <select className={inputCls} value={form.experienceLevel} onChange={(e) => set("experienceLevel", e.target.value)}>
              {EXPERIENCE.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Current status</label>
            <select className={inputCls} value={form.currentStatus} onChange={(e) => set("currentStatus", e.target.value)}>
              <option value="">—</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Institute</label>
            <input className={inputCls} value={form.institute} onChange={(e) => set("institute", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Field of study</label>
            <input className={inputCls} value={form.fieldOfStudy} onChange={(e) => set("fieldOfStudy", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>City</label>
            <input className={inputCls} value={form.city} onChange={(e) => set("city", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>State</label>
            <input className={inputCls} value={form.state} onChange={(e) => set("state", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Country</label>
            <input className={inputCls} value={form.country} onChange={(e) => set("country", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Reset password (optional)</label>
            <input type="password" className={inputCls} value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="Leave blank to keep" autoComplete="new-password" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Subjects (comma-separated slugs)</label>
            <input className={inputCls} value={form.subjects} onChange={(e) => set("subjects", e.target.value)} placeholder="dsa, dbms, dotnet" />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Interests (comma-separated section slugs)</label>
            <input className={inputCls} value={form.interests} onChange={(e) => set("interests", e.target.value)} placeholder="interview, mcq, tutorials" />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
            Cancel
          </button>
          <button type="button" onClick={save} disabled={busy} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50">
            {busy ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
