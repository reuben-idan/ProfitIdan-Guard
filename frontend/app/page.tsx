"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import AgentRun from "@/components/AgentRun";
import DatasetStep, { type DatasetSelection } from "@/components/DatasetStep";
import Stepper from "@/components/Stepper";
import VoiceInput from "@/components/VoiceInput";
import { Alert, Card, LiveDot, btnPrimary } from "@/components/ui";

const DEMO_QUESTION =
  "Sales are up but I'm running out of cash. Find the problem and tell me what to do first.";

const QUICK_QUESTIONS = [
  "Which customers should I chase first for cash?",
  "Is my stock tying up too much cash?",
  "Will I survive the next two weeks of payments?",
  "Which product is killing my margin?",
];

const QUESTION_KEY = "profitpilot.question";
const MODE_KEY = "profitpilot.mode";

function loadDraft(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export default function Home() {
  const router = useRouter();
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const [step, setStep] = useState(0);
  const [dataset, setDataset] = useState<DatasetSelection | null>(null);
  const [question, setQuestion] = useState(DEMO_QUESTION);
  const [mode, setMode] = useState<"instant" | "full">("instant");
  const [msg, setMsg] = useState<string | null>(null);
  const [msgKind, setMsgKind] = useState<"error" | "info">("error");
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    api.health().then(() => setBackendOk(true)).catch(() => setBackendOk(false));
    const draft = loadDraft(QUESTION_KEY);
    if (draft) setQuestion(draft);
    if (loadDraft(MODE_KEY) === "full") setMode("full");
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(QUESTION_KEY, question);
    } catch {
      // private mode — draft simply won't persist
    }
  }, [question]);

  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      // ignore
    }
  }, [mode]);

  const recordsDone = dataset?.ready === true;
  const questionDone = question.trim().length > 0;

  function go(i: number) {
    setStep(i);
    setMsg(null);
    requestAnimationFrame(() => stepHeadingRef.current?.focus());
  }

  function fail(message: string) {
    setMsgKind("error");
    setMsg(message);
  }

  function cancelRun() {
    abortRef.current?.abort();
  }

  async function runReview() {
    if (!dataset?.ready) {
      fail("Pilot needs records first — finish step 1 or explore the demo.");
      setStep(0);
      return;
    }
    if (!questionDone) {
      fail("Ask Pilot something first — one plain sentence is plenty.");
      setStep(1);
      return;
    }
    const fast = mode === "instant";
    setBusy(true);
    setMsg(null);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const timer = window.setTimeout(() => ctrl.abort(), 280000);
    try {
      const opts = dataset.useDemo
        ? { data_dir: "data/demo", demo_mode: fast ? true : undefined }
        : { session_id: dataset.sessionId!, demo_mode: fast ? true : undefined };
      const res = await api.investigate(question.trim(), opts, ctrl.signal);
      router.push(`/investigations/${res.id}`);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        if (ctrl.signal.aborted) {
          setMsgKind("info");
          setMsg("Cancelled — nothing ran, nothing saved. Take your time and run when ready.");
        } else {
          fail("The review timed out — the server may still be waking up. Try the Instant review, which answers in seconds.");
        }
      } else {
        fail(`Pilot couldn't finish: ${(err as Error).message}`);
      }
      setBusy(false);
    } finally {
      window.clearTimeout(timer);
      abortRef.current = null;
    }
  }

  const steps = [
    { id: "records", label: "Records", hint: dataset?.label ?? "Demo or your files", done: recordsDone },
    { id: "question", label: "Question", hint: questionDone ? "Ready to ask" : "Ask like an owner", done: questionDone },
    { id: "review", label: "Review", hint: mode === "instant" ? "Instant · seconds" : "Full AI · ~1 min", done: false },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ── Welcome: calm ledger panel, left-aligned ─────────────────── */}
      <section className="ledger relative overflow-hidden rounded-2xl bg-pine-950 text-white shadow-pop">
        <div className="relative p-5 sm:p-7">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold text-white/70">
            <span className="inline-flex items-center gap-1.5">
              <LiveDot on={backendOk !== false} />
              {backendOk === null ? "Checking backend…" : backendOk ? "Backend online" : "Backend unreachable"}
            </span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>Muse Spark reasoning</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span>TradeGuard verified</span>
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            Sales are up. Cash is gone. Let&apos;s find the leak.
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-relaxed text-white/75">
            Pilot is the AI CFO for distributors: it recomputes your receivables, margins,
            stock, and forecast from your own records, shows the evidence behind every claim,
            and drafts the one move that frees cash fastest. Nothing sends without your approval.
          </p>
          <ol className="mt-5 grid gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-[13px] text-white/75 sm:grid-cols-4">
            {["Pick your records", "Ask in plain words", "Pilot investigates", "You approve the move"].map((t, i) => (
              <li key={t} className="flex items-baseline gap-2">
                <span aria-hidden="true" className="font-display text-base font-bold text-gold-100">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Stepper steps={steps} current={step} onGo={go} />

      {msg && (
        <Alert
          tone={msgKind === "info" ? "info" : "bad"}
          actions={
            <button
              type="button"
              onClick={() => setMsg(null)}
              className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-semibold text-ink/60 hover:text-ink"
            >
              Dismiss
            </button>
          }
        >
          {msg}
        </Alert>
      )}

      {/* ── Step body ──────────────────────────────────────────────── */}
      <Card className="p-4 shadow-pop sm:p-6">
        {step === 0 && (
          <section aria-label="Step 1: records">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-bold tracking-tight outline-none">
              1 · Bring your records
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              Start with the bundled demo for an instant answer, or bring your own month of
              records — Pilot guides you file by file.
            </p>
            <div className="mt-4">
              <DatasetStep onChange={setDataset} />
            </div>
            <div className="mt-5 flex justify-end border-t border-ink/10 pt-4">
              <button
                type="button"
                onClick={() => go(1)}
                disabled={!recordsDone}
                title={!recordsDone ? "Finish your records first — or explore the demo" : undefined}
                className={btnPrimary}
              >
                Continue to your question →
              </button>
            </div>
          </section>
        )}

        {step === 1 && (
          <section aria-label="Step 2: question">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-bold tracking-tight outline-none">
              2 · Ask in your own words
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              Type or speak the question you&apos;d ask an accountant. Reviewing{" "}
              <strong className="text-ink">{dataset?.label ?? "…"}</strong>.
            </p>
            <div className="mt-3 flex flex-col gap-2.5">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                rows={3}
                aria-label="Your question for Pilot"
                placeholder="e.g. Sales are up but I'm running out of cash. What's wrong?"
                className="min-h-[96px] w-full resize-y rounded-xl border border-ink/15 bg-white px-4 py-3 text-[16px] leading-relaxed text-ink placeholder:text-ink/40 transition focus:border-pine-700"
              />
              <div className="flex flex-wrap gap-2">
                <VoiceInput onText={(t) => setQuestion(t)} />
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuestion(q)}
                    className={`min-h-[44px] rounded-full border px-4 py-2 text-left text-[13px] font-medium shadow-card transition active:scale-[0.98] ${
                      question === q
                        ? "border-pine-700 bg-pine-800 text-white"
                        : "border-ink/15 bg-white text-ink/75 hover:border-pine-700/50"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="rounded-xl bg-mist/70 px-4 py-3 text-[13px] leading-relaxed text-ink/70">
                <strong className="text-ink">What happens next:</strong> Pilot reads your
                records, recomputes every figure in code, has TradeGuard verify each claim
                against source rows, then ranks your next move. The review saves to{" "}
                <Link href="/history" className="font-semibold text-pine-800 underline-offset-2 hover:underline">
                  History
                </Link>{" "}
                with its evidence.
              </div>
            </div>
            <div className="mt-5 flex flex-col-reverse gap-2 border-t border-ink/10 pt-4 sm:flex-row sm:justify-between">
              <button
                type="button"
                onClick={() => go(0)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold transition hover:border-pine-700 active:scale-[0.98]"
              >
                ← Back to records
              </button>
              <button type="button" onClick={() => go(2)} disabled={!questionDone} className={btnPrimary}>
                Continue to review →
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section aria-label="Step 3: review">
            <h2 ref={stepHeadingRef} tabIndex={-1} className="text-lg font-bold tracking-tight outline-none">
              3 · Run your review
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-ink/65">
              <strong className="text-ink">{dataset?.label}</strong>
              <span aria-hidden="true"> · </span>
              <span className="italic">“{question.trim().slice(0, 90)}{question.trim().length > 90 ? "…" : ""}”</span>
            </p>

            <div role="radiogroup" aria-label="Review depth" className="mt-4 grid gap-2 sm:grid-cols-2">
              {(
                [
                  { id: "instant" as const, title: "Instant review", meta: "Seconds · always available", body: "The deterministic engine runs all 10 finance tools plus TradeGuard verification. No model call, no waiting, no API key needed." },
                  { id: "full" as const, title: "Full AI investigation", meta: "~1 min · needs backend API key", body: "Muse Spark plans the audit like a CFO — testing competing explanations across your records — then TradeGuard re-verifies every claim." },
                ]
              ).map((opt) => {
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMode(opt.id)}
                    className={`min-h-[120px] rounded-xl border-2 p-4 text-left transition active:scale-[0.99] ${
                      active ? "border-pine-800 bg-pine-50 shadow-card" : "border-ink/10 bg-white hover:border-pine-700/40"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[15px] font-bold">
                      <span
                        aria-hidden="true"
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 text-[11px] ${
                          active ? "border-pine-800 bg-pine-800 text-white" : "border-ink/25 text-transparent"
                        }`}
                      >
                        ✓
                      </span>
                      {opt.title}
                    </span>
                    <span className="mt-1 block pl-7 text-xs font-bold uppercase tracking-wide text-pine-700">{opt.meta}</span>
                    <span className="mt-1.5 block pl-7 text-[13px] leading-snug text-ink/65">{opt.body}</span>
                  </button>
                );
              })}
            </div>

            {busy ? (
              <div className="mt-4">
                <AgentRun fast={mode === "instant"} onCancel={cancelRun} />
              </div>
            ) : (
              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-ink/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => go(1)}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-lg border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold transition hover:border-pine-700 active:scale-[0.98]"
                >
                  ← Back to question
                </button>
                <button
                  type="button"
                  onClick={runReview}
                  disabled={!recordsDone || !questionDone}
                  className={`${btnPrimary} sm:min-w-[240px]`}
                >
                  Run {mode === "instant" ? "instant review" : "AI investigation"}
                </button>
              </div>
            )}
          </section>
        )}
      </Card>

      {/* ── Trust strip ────────────────────────────────────────────── */}
      <section aria-label="Why owners trust Pilot" className="grid gap-2.5 sm:grid-cols-3">
        {[
          { title: "Proof, not vibes", body: "Money is computed in Decimal code; a wrong number fails loudly as contradicted." },
          { title: "You stay in charge", body: "Actions above the verified ceiling are rejected; nothing sends itself." },
          { title: "An audit trail", body: "Every review keeps its evidence and verdicts in History for your accountant." },
        ].map((t) => (
          <div key={t.title} className="rounded-xl border border-ink/10 bg-white p-4 shadow-card">
            <p className="flex items-center gap-2 text-sm font-bold">
              <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-full bg-pine-800 text-[11px] font-bold text-white">✓</span>
              {t.title}
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink/65">{t.body}</p>
          </div>
        ))}
      </section>
      <p className="text-center text-sm">
        <Link href="/pricing" className="font-bold text-pine-800 underline-offset-2 hover:underline">
          See pricing — from GH₵0 to try, GH₵450/mo to run the business on it →
        </Link>
      </p>
    </div>
  );
}
