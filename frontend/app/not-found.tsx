import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg space-y-4 py-8 text-center">
      <p aria-hidden="true" className="font-display text-6xl font-bold text-pine-200">
        404
      </p>
      <h1 className="font-display text-2xl font-bold tracking-tight">This page isn&apos;t in the ledger</h1>
      <p className="text-[15px] leading-relaxed text-ink/65">
        It may have moved, or the address has a typo. Your reviews are safe in History.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link
          href="/"
          className="inline-flex min-h-[48px] items-center rounded-lg bg-pine-800 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-pine-900 active:scale-[0.98]"
        >
          Start a review
        </Link>
        <Link
          href="/history"
          className="inline-flex min-h-[48px] items-center rounded-lg border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold transition hover:border-pine-700 active:scale-[0.98]"
        >
          Past reviews
        </Link>
      </div>
    </div>
  );
}
