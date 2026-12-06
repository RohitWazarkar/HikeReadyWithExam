import Link from "next/link";
import { getRegistrationOptions } from "@/lib/queries";
import { SignupWizard } from "@/components/SignupWizard";
import { VantaBackground } from "@/components/VantaBackground";

export const metadata = {
  title: "Sign Up",
  description: "Create your HikeReady account and personalize your interview prep.",
};

export default async function SignupPage() {
  const options = await getRegistrationOptions();

  return (
    <div className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden">
      {/* Animated network background (client-only, theme-tinted) */}
      <VantaBackground className="absolute inset-0 -z-10" />
      <div className="absolute inset-0 -z-10 bg-white/40 backdrop-blur-[1px] dark:bg-black/40" aria-hidden="true" />

      <main className="mx-auto max-w-2xl px-6 py-10">
        <nav className="mb-6 text-sm text-zinc-600 dark:text-zinc-300">
          <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
            Home
          </Link>{" "}
          <span aria-hidden="true">/</span>{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-100">Sign Up</span>
        </nav>

        <header className="animate-in mb-6 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-white">
            Join HikeReady
          </h1>
          <p className="mt-2 text-zinc-700 dark:text-zinc-300">
            Create an account to personalize your interview prep.
          </p>
        </header>

        <SignupWizard options={options} />
      </main>
    </div>
  );
}
