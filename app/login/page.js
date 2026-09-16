import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const metadata = {
  title: "Log In",
  description: "Log in to HikeReady with a one-time email code.",
};

export default function LoginPage() {
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <nav className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="hover:text-emerald-600 dark:hover:text-emerald-400">
          Home
        </Link>{" "}
        <span aria-hidden="true">/</span>{" "}
        <span className="text-zinc-700 dark:text-zinc-300">Log In</span>
      </nav>
      <LoginForm />
    </main>
  );
}
