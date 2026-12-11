"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

/** Slim production banner: appears only when the backend is unreachable,
 * with a retry that re-checks health. Silent when all is well. */
export default function BackendBanner() {
  const [state, setState] = useState<"checking" | "ok" | "down">("checking");
  const [dismissed, setDismissed] = useState(false);

  const check = useCallback(() => {
    setState("checking");
    api
      .health()
      .then(() => {
        setState("ok");
        setDismissed(false);
      })
      .catch(() => setState("down"));
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (state !== "down" || dismissed) return null;

  return (
    <div role="alert" className="border-b border-gold-700/30 bg-gold-100/60">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 text-sm sm:px-6">
        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-700 text-[11px] font-bold text-white">
          !
        </span>
        <p className="min-w-0 flex-1 text-ink">
          <strong>Can&apos;t reach the backend.</strong>{" "}
          <span className="text-ink/70">Is it running on :8000? Your work on this page is safe.</span>
        </p>
        <span className="flex gap-1">
          <button
            type="button"
            onClick={check}
            className="inline-flex min-h-[36px] items-center rounded-lg bg-pine-800 px-3.5 py-1 text-[13px] font-bold text-white transition hover:bg-pine-900 active:scale-[0.98]"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="inline-flex min-h-[36px] items-center rounded-lg px-3 py-1 text-[13px] font-semibold text-ink/60 hover:text-ink"
          >
            Dismiss
          </button>
        </span>
      </div>
    </div>
  );
}
