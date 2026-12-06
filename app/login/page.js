import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";
import { VantaBackground } from "@/components/VantaBackground";

export const metadata = {
  title: "Log In",
  description: "Log in to HikeReady.",
};

export default function LoginPage() {
  return (
    <div className="relative min-h-[calc(100vh-4rem)] w-full overflow-hidden">
      {/* Animated network background (client-only, theme-tinted) */}
      <VantaBackground className="absolute inset-0 -z-10" />
      {/* Soft overlay so the form stays readable over the animation */}
      <div className="absolute inset-0 -z-10 bg-white/40 backdrop-blur-[1px] dark:bg-black/40" aria-hidden="true" />

      <main className="mx-auto flex max-w-md flex-col px-6 py-12">
        <nav className="mb-6 text-sm text-zinc-600 dark:text-zinc-300">
          <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
            Home
          </Link>{" "}
          <span aria-hidden="true">/</span>{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-100">Log In</span>
        </nav>
        <LoginForm />
      </main>
    </div>
  );
}
