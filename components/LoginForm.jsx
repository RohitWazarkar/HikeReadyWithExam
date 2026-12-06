"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";
import { MailIcon, ArrowRightIcon, UserIcon, LayersIcon } from "./icons";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [admin, setAdmin] = useState(false); // admin login mode

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  async function login() {
    if (!emailOk) return toast.warn("Enter a valid email.");
    if (!password) return toast.warn("Enter your password.");
    setBusy(true);
    try {
      const endpoint = admin ? "/api/auth/admin-login" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(admin ? "Admin sign-in failed" : "Can't sign in", data.error || "Try again.");
        return;
      }
      if (admin) {
        toast.success("Welcome, admin", "");
        router.push("/admin");
      } else {
        toast.success("Welcome back!", "");
        router.push("/");
      }
      router.refresh();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={`animate-in relative rounded-2xl border p-6 shadow-xl backdrop-blur-md sm:p-8 bg-white/80 dark:bg-zinc-900/75 ${
        admin
          ? "border-indigo-300 ring-1 ring-indigo-200 dark:border-indigo-800 dark:ring-indigo-900/50"
          : "border-zinc-200/80 dark:border-zinc-700/70"
      }`}
    >
      {/* Admin toggle (top-right) */}
      <button
        type="button"
        onClick={() => setAdmin((v) => !v)}
        className={`absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
          admin
            ? "bg-indigo-600 text-white hover:bg-indigo-700"
            : "border border-zinc-200 text-zinc-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-indigo-700 dark:hover:text-indigo-300"
        }`}
        aria-pressed={admin}
      >
        <LayersIcon className="h-3.5 w-3.5" />
        {admin ? "Admin mode" : "Admin"}
      </button>

      <div className="flex flex-col items-center text-center">
        <span
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            admin
              ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400"
              : "bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400"
          }`}
        >
          {admin ? <UserIcon className="h-6 w-6" /> : <MailIcon className="h-6 w-6" />}
        </span>
        <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">
          {admin ? "Admin log in" : "Log in"}
        </h2>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {admin
            ? "Sign in with your admin account to manage users."
            : "Enter your email and password to continue."}
        </p>
      </div>

      <div className="mt-6">
        <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Email</label>
        <input
          type="email"
          className={inputCls}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={admin ? "admin@hikeready.dev" : "you@example.com"}
          autoComplete="email"
        />
      </div>
      <div className="mt-4">
        <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Password</label>
        <input
          type="password"
          className={inputCls}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          autoComplete="current-password"
          onKeyDown={(e) => e.key === "Enter" && login()}
        />
      </div>

      <button
        type="button"
        onClick={login}
        disabled={busy}
        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-50 ${
          admin ? "bg-indigo-600 hover:bg-indigo-700" : "bg-emerald-600 hover:bg-emerald-700"
        }`}
      >
        {busy ? "Logging in…" : admin ? "Log in as admin" : "Log in"}{" "}
        <ArrowRightIcon className="h-4 w-4" />
      </button>

      {!admin && (
        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          New here?{" "}
          <Link href="/signup" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
            Create an account
          </Link>
        </p>
      )}
    </div>
  );
}
