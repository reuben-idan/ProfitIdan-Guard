"use client";

import { useEffect, useState } from "react";

const STAGES = [
  { title: "Reading your records", detail: "Loading invoices, bills, bank, sales, and stock." },
  { title: "Recomputing every figure", detail: "Decimal math in code — the model never guesses money." },
  { title: "Verifying claims", detail: "TradeGuard re-runs each amount against source rows." },
  { title: "Ranking your next move", detail: "Ordering actions by cash freed fastest." },
];

/** Inline agentic run feed: Pilot narrates while the review runs. Unlike a
 * modal it never traps the user — they can cancel or keep reading. */
export default function AgentRun({
  fast,
  onCancel,
}: {
  fast: boolean;
  onCancel: () => void;
}) {
  const [stage, setStage] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const pace = fast ? 1500 : 12000;
    const advance = window.setInterval(
      () => setStage((s) => Math.min(s + 1, STAGES.length - 1)),
      pace
    );
    const clock = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => {
      window.clearInterval(advance);
      window.clearInterval(clock);
    };
  }, [fast]);

  return (
    <div role="status" aria-live="polite" className="overflow-hidden rounded-xl border border-pine-800/25 bg-pine-950 text-white shadow-card">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
        <span aria-hidden="true" className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-100 font-display text-lg font-bold text-pine-950">
          P
          <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pine-200 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-pine-950 bg-pine-200" />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-tight">
            Pilot is on it
            <span className="ml-2 font-normal tabular-nums text-white/60">{elapsed}s</span>
          </p>
          <p className="truncate text-xs text-white/60">
            {fast ? "Instant review — usually just a few seconds." : "Full AI investigation — usually one to three minutes."}
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[40px] shrink-0 items-center rounded-lg border border-white/25 px-3.5 py-1.5 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-[0.98]"
        >
          Cancel
        </button>
      </div>
      <ol className="space-y-1 px-4 py-3">
        {STAGES.map((s, i) => {
          const done = i < stage;
          const active = i === stage;
          return (
            <li key={s.title} className="flex items-start gap-3 py-1.5 text-sm">
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  done ? "bg-pine-200 text-pine-950" : active ? "bg-white/15 text-white" : "bg-white/10 text-white/40"
                }`}
              >
                {done ? "✓" : active ? <span className="h-2 w-2 animate-pulse rounded-full bg-gold-100" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={`block font-semibold leading-tight ${done || active ? "" : "text-white/45"}`}>
                  {s.title}
                </span>
                {(done || active) && <span className="block text-xs leading-snug text-white/60">{s.detail}</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
