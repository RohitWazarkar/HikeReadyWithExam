"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";
import { MailIcon, SparkleIcon, ArrowRightIcon } from "./icons";

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";

export function LoginForm() {
  const router = useRouter();
  const toast = useToast();
  const [stage, setStage] = useState("email"); // "email" | "otp"
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState(null);
  const [busy, setBusy] = useState(false);

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  async function requestCode() {
    if (!emailOk) return toast.warn("Enter a valid email.");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Can't sign in", data.error || "Try again.");
        return;
      }
      setDevCode(data.devCode || null);
      setStage("otp");
      if (data.emailSent) toast.success("Code sent", "Check your email.");
      else toast.info("Code generated", "Email sending is off in dev — use the code shown.");
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (otp.trim().length !== 6) return toast.warn("Enter the 6-digit code.");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Verification failed", data.error || "Try again.");
        return;
      }
      toast.success("Welcome back!", "");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="animate-in rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      {stage === "email" ? (
        <>
          <div className="flex flex-col items-center text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <MailIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">Log in</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              We'll email you a one-time code.
            </p>
          </div>
          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300">Email</label>
            <input
              type="email"
              className={inputCls}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              onKeyDown={(e) => e.key === "Enter" && requestCode()}
            />
          </div>
          <button
            type="button"
            onClick={requestCode}
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send code"} <ArrowRightIcon className="h-4 w-4" />
          </button>
        </>
      ) : (
        <>
          <div className="flex flex-col items-center text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <SparkleIcon className="h-6 w-6" />
            </span>
            <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">Enter your code</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Sent to {email}</p>
          </div>
          {devCode && (
            <p className="mx-auto mt-4 max-w-xs rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              Dev mode: your code is <strong>{devCode}</strong>
            </p>
          )}
          <input
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && verify()}
            placeholder="••••••"
            className="mx-auto mt-5 block w-48 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-zinc-900 outline-none focus:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
          <button
            type="button"
            onClick={verify}
            disabled={busy}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-50"
          >
            {busy ? "Verifying…" : "Verify & log in"}
          </button>
          <button
            type="button"
            onClick={() => { setStage("email"); setOtp(""); setDevCode(null); }}
            className="mt-3 w-full text-center text-sm text-zinc-500 hover:text-emerald-600 dark:text-zinc-400"
          >
            Use a different email
          </button>
        </>
      )}

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        New here?{" "}
        <Link href="/signup" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
          Create an account
        </Link>
      </p>
    </div>
  );
}
