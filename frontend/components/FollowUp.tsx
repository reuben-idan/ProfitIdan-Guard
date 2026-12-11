"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import AgentRun from "@/components/AgentRun";
import VoiceInput from "@/components/VoiceInput";
import { Alert, btnPrimary } from "@/components/ui";

function datasetOpts(ref: string | undefined) {
  if (!ref) return null;
  if (ref === "demo") return { data_dir: "data/demo" };
  if (ref.startsWith("session:")) {
    const id = ref.slice("session:".length).trim();
    return id ? { session_id: id } : null;
  }
  return null;
}

/** Ask-a-follow-up: runs a new investigation against the same dataset and
 * lands on its report. The conversation continues instead of restarting. */
export default function FollowUp({ datasetRef }: { datasetRef: string | undefined }) {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [fast, setFast] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function run() {
    const q = question.trim();
    if (!q || busy) return;
    const opts = datasetOpts(datasetRef);
    if (!opts) {
      setError("This review's dataset is no longer around (its session expired on the free tier). Start a fresh review from the home page — the demo works instantly.");
      return;
    }
    setBusy(true);
    setError(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = window.setTimeout(() => ctrl.abort(), 280000);
    try {
      const res = await api.investigate(q, { ...opts, demo_mode: fast ? true : undefined }, ctrl.signal);
      router.push(`/investigations/${res.id}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("That run was stopped — nothing saved. Ask again whenever you're ready.");
      } else {
        setError(`Pilot couldn't finish: ${(err as Error).message}`);
      }
      setBusy(false);
    } finally {
      window.clearTimeout(timer);
      abortRef.current = null;
    }
  }

  return (
    <section aria-label="Ask a follow-up" className="rounded-2xl border border-pine-800/20 bg-white p-4 shadow-card sm:p-5">
      <h2 className="text-lg font-bold tracking-tight">Ask a follow-up</h2>
      <p className="mt-0.5 text-sm leading-relaxed text-ink/60">
        Pilot re-reads the same records — dig into a finding, or ask what changes the answer.
      </p>
      {busy ? (
        <div className="mt-3">
          <AgentRun fast={fast} onCancel={() => abortRef.current?.abort()} />
        </div>
      ) : (
        <div className="mt-3 space-y-2.5">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={2}
            aria-label="Follow-up question"
            placeholder="e.g. What if my biggest customer pays late again next month?"
            className="min-h-[72px] w-full resize-y rounded-xl border border-ink/15 bg-white px-4 py-3 text-[16px] leading-relaxed placeholder:text-ink/40 transition focus:border-pine-700"
          />
          <div className="flex flex-wrap items-center gap-2">
            <VoiceInput onText={(t) => setQuestion(t)} />
            <span role="group" aria-label="Follow-up depth" className="inline-flex overflow-hidden rounded-full border border-ink/15">
              {(
                [
                  { id: true, label: "Instant" },
                  { id: false, label: "Full AI" },
                ] as const
              ).map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => setFast(o.id)}
                  aria-pressed={fast === o.id}
                  className={`min-h-[44px] px-4 py-2 text-[13px] font-bold transition ${
                    fast === o.id ? "bg-pine-800 text-white" : "bg-white text-ink/65 hover:text-ink"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </span>
            <button
              type="button"
              onClick={run}
              disabled={question.trim().length === 0}
              className={`${btnPrimary} ml-auto`}
            >
              Ask Pilot
            </button>
          </div>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <Alert tone="bad">{error}</Alert>
        </div>
      )}
    </section>
  );
}
