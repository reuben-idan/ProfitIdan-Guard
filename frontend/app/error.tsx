"use client";

import { useEffect } from "react";
import Link from "next/link";

/** Route-level safety net: a friendly recovery instead of a blank crash. */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("ProfitPilot route error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg space-y-4 py-8 text-center">
      <p aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 font-display text-2xl font-bold text-gold-800">
        !
      </p>
      <h1 className="font-display text-2xl font-bold tracking-tight">Something hiccuped</h1>
      <p className="text-[15px] leading-relaxed text-ink/65">
        Pilot dropped this page, but your data is safe. Try again — or head home and
        re-run the review in seconds.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[48px] items-center rounded-lg bg-pine-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-pine-900 active:scale-[0.98]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center rounded-lg border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold transition hover:border-pine-700 active:scale-[0.98]"
        >
          Back home
        </Link>
      </div>
    </div>
  );
}
