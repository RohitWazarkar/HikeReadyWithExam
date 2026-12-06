"use client";

import { useEffect, useRef, useState } from "react";

// Animated Vanta NET background, scoped to one element. Client-only.
// - Loads three + vanta.net dynamically (so they don't bloat other routes).
// - Tinted to the HikeReady emerald brand.
// - Respects prefers-reduced-motion (renders a static gradient instead).
// - Cleans up the WebGL instance on unmount to avoid leaks.
export function VantaBackground({ className = "" }) {
  const ref = useRef(null);
  const effectRef = useRef(null);
  // Decide reduced-motion once, during initial render (not inside the effect).
  const [reduced] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    // Skip initializing the animation if the user prefers reduced motion.
    if (reduced) return;

    let cancelled = false;
    (async () => {
      const THREE = await import("three");
      const NET = (await import("vanta/dist/vanta.net.min")).default;
      if (cancelled || !ref.current || effectRef.current) return;

      const dark =
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("dark");

      effectRef.current = NET({
        el: ref.current,
        THREE,
        mouseControls: true,
        touchControls: true,
        gyroControls: false,
        minHeight: 200.0,
        minWidth: 200.0,
        scale: 1.0,
        scaleMobile: 1.0,
        points: 14.0,
        maxDistance: 22.0,
        spacing: 18.0,
        // HikeReady emerald/teal palette.
        color: 0x10b981, // line/point color (emerald-500)
        backgroundColor: dark ? 0x0a0a0a : 0xf6fdfa, // near-black / mint-white
      });
    })();

    return () => {
      cancelled = true;
      if (effectRef.current) {
        try { effectRef.current.destroy(); } catch { /* ignore */ }
        effectRef.current = null;
      }
    };
  }, [reduced]);

  if (reduced) {
    // Static, motion-free fallback that still matches the theme.
    return (
      <div
        aria-hidden="true"
        className={`bg-gradient-to-br from-emerald-50 via-white to-teal-50 dark:from-emerald-950/40 dark:via-zinc-950 dark:to-teal-950/30 ${className}`}
      />
    );
  }

  return <div ref={ref} aria-hidden="true" className={className} />;
}
