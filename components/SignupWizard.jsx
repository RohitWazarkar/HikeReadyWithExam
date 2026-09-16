"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";
import { ArrowRightIcon, CheckSquareIcon, UserIcon, LayersIcon, SparkleIcon } from "./icons";

const GENDERS = [
  { v: "Male", l: "Male" },
  { v: "Female", l: "Female" },
  { v: "Other", l: "Other" },
  { v: "PreferNotToSay", l: "Prefer not to say" },
];
const QUALIFICATIONS = [
  { v: "HighSchool", l: "High School" },
  { v: "Diploma", l: "Diploma" },
  { v: "Bachelors", l: "Bachelor's" },
  { v: "Masters", l: "Master's" },
  { v: "PhD", l: "PhD" },
  { v: "Other", l: "Other" },
];
const STATUSES = [
  { v: "Student", l: "Student" },
  { v: "Fresher", l: "Fresher" },
  { v: "Working", l: "Working professional" },
  { v: "CareerSwitcher", l: "Career switcher" },
];
const EXPERIENCE = [
  { v: "Beginner", l: "Beginner" },
  { v: "Intermediate", l: "Intermediate" },
  { v: "Advanced", l: "Advanced" },
];

const inputCls =
  "w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-400 focus:border-emerald-400 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-white";
const labelCls = "mb-1.5 block text-sm font-medium text-zinc-700 dark:text-zinc-300";

export function SignupWizard({ options }) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0); // 0 account, 1 education, 2 interests, 3 otp
  const [busy, setBusy] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const [otp, setOtp] = useState("");

  const [f, setF] = useState({
    name: "",
    email: "",
    gender: "",
    qualification: "",
    institute: "",
    fieldOfStudy: "",
    graduationYear: "",
    currentStatus: "",
    experienceLevel: "Beginner",
    city: "",
    state: "",
    country: "",
    domain: options.domains[0]?.slug || "",
    subjects: [],
    interests: [],
    heardFrom: "",
    agreedToTerms: false,
    marketingOptIn: false,
  });

  const set = (k, v) => setF((prev) => ({ ...prev, [k]: v }));
  const toggleArr = (k, val) =>
    setF((prev) => ({
      ...prev,
      [k]: prev[k].includes(val) ? prev[k].filter((x) => x !== val) : [...prev[k], val],
    }));

  const selectedDomain = options.domains.find((d) => d.slug === f.domain);
  const subjectOptions = selectedDomain?.subjects || [];

  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email);

  function next() {
    if (step === 0) {
      if (f.name.trim().length < 2) return toast.warn("Enter your full name.");
      if (!emailOk) return toast.warn("Enter a valid email.");
    }
    setStep((s) => s + 1);
  }
  const back = () => setStep((s) => Math.max(0, s - 1));

  async function submitRegister() {
    if (!f.agreedToTerms) return toast.warn("Please accept the terms to continue.");
    setBusy(true);
    try {
      const payload = {
        ...f,
        graduationYear: f.graduationYear ? Number(f.graduationYear) : undefined,
      };
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Couldn't sign up", data.error || "Try again.");
        return;
      }
      setDevCode(data.devCode || null);
      setStep(3);
      if (data.emailSent) toast.success("Code sent", "Check your email for the 6-digit code.");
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
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.email, code: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error("Verification failed", data.error || "Try again.");
        return;
      }
      toast.success("Welcome to HikeReady!", "Your account is ready.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Network error", "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const steps = ["Account", "Education", "Interests", "Verify"];

  return (
    <div className="animate-in rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900">
      {/* Stepper */}
      <div className="mb-6 flex items-center gap-2">
        {steps.map((label, i) => (
          <div key={label} className="flex flex-1 items-center gap-2">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                i <= step
                  ? "bg-emerald-600 text-white"
                  : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
              }`}
            >
              {i + 1}
            </span>
            {i < steps.length - 1 && (
              <span className={`h-0.5 flex-1 rounded ${i < step ? "bg-emerald-500" : "bg-zinc-200 dark:bg-zinc-800"}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 0: Account */}
      {step === 0 && (
        <div className="space-y-4">
          <StepTitle icon={UserIcon} title="Create your account" subtitle="Let's start with the basics." />
          <div>
            <label className={labelCls}>Full name</label>
            <input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Your name" />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" className={inputCls} value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label className={labelCls}>Gender</label>
            <select className={inputCls} value={f.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Select…</option>
              {GENDERS.map((g) => <option key={g.v} value={g.v}>{g.l}</option>)}
            </select>
          </div>
        </div>
      )}

      {/* Step 1: Education */}
      {step === 1 && (
        <div className="space-y-4">
          <StepTitle icon={LayersIcon} title="Your background" subtitle="Helps us tailor content (all optional)." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Qualification</label>
              <select className={inputCls} value={f.qualification} onChange={(e) => set("qualification", e.target.value)}>
                <option value="">Select…</option>
                {QUALIFICATIONS.map((q) => <option key={q.v} value={q.v}>{q.l}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Current status</label>
              <select className={inputCls} value={f.currentStatus} onChange={(e) => set("currentStatus", e.target.value)}>
                <option value="">Select…</option>
                {STATUSES.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className={labelCls}>College / Institute</label>
            <input className={inputCls} value={f.institute} onChange={(e) => set("institute", e.target.value)} placeholder="Institute name" />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Field of study</label>
              <input className={inputCls} value={f.fieldOfStudy} onChange={(e) => set("fieldOfStudy", e.target.value)} placeholder="e.g. Computer Science" />
            </div>
            <div>
              <label className={labelCls}>Graduation year</label>
              <input type="number" className={inputCls} value={f.graduationYear} onChange={(e) => set("graduationYear", e.target.value)} placeholder="2025" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={labelCls}>City</label>
              <input className={inputCls} value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="City" />
            </div>
            <div>
              <label className={labelCls}>State</label>
              <input className={inputCls} value={f.state} onChange={(e) => set("state", e.target.value)} placeholder="State" />
            </div>
            <div>
              <label className={labelCls}>Country</label>
              <input className={inputCls} value={f.country} onChange={(e) => set("country", e.target.value)} placeholder="Country" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Experience level</label>
            <div className="flex gap-2">
              {EXPERIENCE.map((x) => (
                <button
                  key={x.v}
                  type="button"
                  onClick={() => set("experienceLevel", x.v)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                    f.experienceLevel === x.v
                      ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400"
                  }`}
                >
                  {x.l}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Interests */}
      {step === 2 && (
        <div className="space-y-5">
          <StepTitle icon={CheckSquareIcon} title="Your interests" subtitle="Pick your domain, subjects, and goals." />

          {/* Domain (single) */}
          <div>
            <label className={labelCls}>Interest domain</label>
            <div className="grid grid-cols-2 gap-3">
              {options.domains.map((d) => (
                <button
                  key={d.slug}
                  type="button"
                  onClick={() => { set("domain", d.slug); set("subjects", []); }}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition-all ${
                    f.domain === d.slug
                      ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>

          {/* Subjects (multi checkbox) */}
          <div>
            <label className={labelCls}>Subjects you want to focus on</label>
            {subjectOptions.length === 0 ? (
              <p className="text-sm text-zinc-500">No subjects yet for this domain.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {subjectOptions.map((s) => {
                  const on = f.subjects.includes(s.slug);
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      onClick={() => toggleArr("subjects", s.slug)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                        on
                          ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400"
                      }`}
                    >
                      <span className={`flex h-4 w-4 items-center justify-center rounded border ${on ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-300 dark:border-zinc-600"}`}>
                        {on && "✓"}
                      </span>
                      {s.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Goals / concerns (multi checkbox) */}
          <div>
            <label className={labelCls}>What do you want to use HikeReady for?</label>
            <div className="flex flex-wrap gap-2">
              {options.sections.map((s) => {
                const on = f.interests.includes(s.slug);
                return (
                  <button
                    key={s.slug}
                    type="button"
                    onClick={() => toggleArr("interests", s.slug)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                      on
                        ? "border-emerald-400 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400"
                    }`}
                  >
                    <span className={`flex h-4 w-4 items-center justify-center rounded border ${on ? "border-emerald-500 bg-emerald-500 text-white" : "border-zinc-300 dark:border-zinc-600"}`}>
                      {on && "✓"}
                    </span>
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className={labelCls}>How did you hear about us? (optional)</label>
            <input className={inputCls} value={f.heardFrom} onChange={(e) => set("heardFrom", e.target.value)} placeholder="Friend, search, social…" />
          </div>

          {/* Consent */}
          <div className="space-y-2 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-950/50">
            <label className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
              <input type="checkbox" checked={f.agreedToTerms} onChange={(e) => set("agreedToTerms", e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
              <span>I agree to the Terms and Privacy Policy.</span>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-zinc-500 dark:text-zinc-400">
              <input type="checkbox" checked={f.marketingOptIn} onChange={(e) => set("marketingOptIn", e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
              <span>Email me updates and new content (optional).</span>
            </label>
          </div>
        </div>
      )}

      {/* Step 3: OTP */}
      {step === 3 && (
        <div className="space-y-4 text-center">
          <StepTitle icon={SparkleIcon} title="Verify your email" subtitle={`We sent a 6-digit code to ${f.email}.`} center />
          {devCode && (
            <p className="mx-auto max-w-xs rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              Dev mode (email off): your code is <strong>{devCode}</strong>
            </p>
          )}
          <input
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="••••••"
            className="mx-auto block w-48 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-zinc-900 outline-none focus:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>
      )}

      {/* Nav buttons */}
      <div className="mt-8 flex items-center justify-between gap-3">
        {step > 0 && step < 3 ? (
          <button type="button" onClick={back} className="rounded-xl px-4 py-2.5 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
            Back
          </button>
        ) : <span />}

        {step < 2 && (
          <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-95">
            Continue <ArrowRightIcon className="h-4 w-4" />
          </button>
        )}
        {step === 2 && (
          <button type="button" onClick={submitRegister} disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-95 disabled:opacity-50">
            {busy ? "Sending code…" : "Create account"} <ArrowRightIcon className="h-4 w-4" />
          </button>
        )}
        {step === 3 && (
          <button type="button" onClick={verify} disabled={busy} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-emerald-700 active:scale-95 disabled:opacity-50">
            {busy ? "Verifying…" : "Verify & finish"}
          </button>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-emerald-600 hover:underline dark:text-emerald-400">
          Log in
        </Link>
      </p>
    </div>
  );
}

function StepTitle({ icon: Icon, title, subtitle, center }) {
  return (
    <div className={center ? "flex flex-col items-center" : ""}>
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
        <Icon className="h-6 w-6" />
      </span>
      <h2 className="mt-3 text-xl font-bold text-zinc-900 dark:text-white">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
    </div>
  );
}
