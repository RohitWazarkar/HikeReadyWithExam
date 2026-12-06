import { SITE, getSiteUrl } from "@/lib/site";
import { FeatureGrid } from "@/components/FeatureGrid";
import { LandingHero } from "@/components/LandingHero";
import { getCurrentUser } from "@/lib/auth";

// Home page:
//   - Logged out  -> an attractive landing page with Login / Sign Up CTAs.
//   - Logged in   -> the app dashboard: feature cards personalized by the
//                    user's goals (interests), domain, and subjects.
export default async function Home() {
  const user = await getCurrentUser();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    description: SITE.description,
    url: getSiteUrl(),
  };

  // Not logged in -> marketing landing page.
  if (!user) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <LandingHero />
      </>
    );
  }

  // Logged in -> personalized dashboard.
  const firstName = (user.name || "").trim().split(/\s+/)[0] || "there";
  const prefs = {
    interests: Array.isArray(user.interests) ? user.interests : [],
    domain: user.domain || null,
    subjects: Array.isArray(user.subjects) ? user.subjects : [],
  };

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Welcome bar */}
      <section className="animate-in rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-6 dark:border-emerald-900/40 dark:from-emerald-950/40 dark:via-zinc-950 dark:to-teal-950/30">
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          Welcome back, {firstName} 👋
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
          What would you like to do today?
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Jump back into your prep — we&apos;ve put your picks first.
        </p>
      </section>

      {/* Feature cards (personalized) */}
      <section className="mt-8">
        <h2 className="mb-4 text-lg font-bold text-zinc-900 dark:text-white">Explore</h2>
        <FeatureGrid prefs={prefs} />
      </section>
    </main>
  );
}
