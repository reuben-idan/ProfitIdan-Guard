"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { api, type InvestigationRecord, type RecommendedAction } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import CountUp from "@/components/CountUp";
import FollowUp from "@/components/FollowUp";
import InsightCharts from "@/components/InsightCharts";
import InvestigationPanel from "@/components/InvestigationPanel";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { ShareActions } from "@/components/FileDrop";
import { Alert, Pill, Spinner } from "@/components/ui";
import { timeAgo } from "@/lib/format";

function TopMove({
  action,
  question,
  currency,
}: {
  action: RecommendedAction;
  question: string;
  currency: string;
}) {
  const [drafting, setDrafting] = useState(false);
  const [draftedId, setDraftedId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function draft() {
    setDrafting(true);
    setMsg(null);
    try {
      const res = await api.draftAction({
        type: ["payment_reminder", "supplier_review", "purchase_hold"].includes(action.type ?? "")
          ? (action.type as string)
          : "supplier_review",
        target: action.target ?? "unknown",
        amount: action.amount ?? "0.00",
        finding_ref: question.slice(0, 120),
        verified_amount: action.amount ?? "0.00",
        currency,
      });
      setDraftedId(res.id);
    } catch (err) {
      setMsg(`Draft failed: ${(err as Error).message}`);
    } finally {
      setDrafting(false);
    }
  }

  return (
    <section aria-label="Your top move" className="rounded-2xl border border-gold-700/30 bg-gold-100/40 p-4 shadow-card sm:p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-gold-800">Your top move</p>
      <p className="mt-1.5 text-[15px] font-bold leading-snug">
        {action.type?.replace(/_/g, " ")} — {action.target} ·{" "}
        <span className="font-display tabular-nums">{formatMoney(action.amount, currency)}</span>
      </p>
      <p className="mt-1 text-sm leading-relaxed text-ink/70">
        {action.reason}
        {action.timeframe_days ? ` Act within ${action.timeframe_days} days.` : ""}
      </p>
      {msg && (
        <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-clay">{msg}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {draftedId ? (
          <p role="status" className="text-sm font-semibold text-pine-900">
            Drafted and waiting for you —{" "}
            <Link href="/actions" className="font-bold underline-offset-2 hover:underline">
              review and approve it →
            </Link>
          </p>
        ) : (
          <button
            type="button"
            onClick={draft}
            disabled={drafting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-pine-800 px-5 py-2 text-sm font-bold text-white transition hover:bg-pine-900 active:scale-[0.98] disabled:opacity-50"
          >
            {drafting ? (
              <><Spinner /> Drafting…</>
            ) : (
              "Draft this action"
            )}
          </button>
        )}
        <a href="#next-move" className="inline-flex min-h-[44px] items-center px-2 text-sm font-semibold text-pine-800 underline-offset-2 hover:underline">
          See all ranked moves
        </a>
      </div>
    </section>
  );
}

export default function InvestigationPage() {
  const params = useParams<{ id: string }>();
  const [record, setRecord] = useState<InvestigationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getInvestigation(params.id)
      .then((r) => setRecord(r))
      .catch((err) => setError((err as Error).message));
  }, [params.id]);

  if (error) {
    return (
      <div className="space-y-3">
        <Alert
          tone="bad"
          title="Couldn't open that review"
          actions={
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-lg bg-pine-800 px-4 py-1.5 text-sm font-bold text-white"
            >
              Start a new review
            </Link>
          }
        >
          {error} — on the free tier, history resets when the server sleeps.
        </Alert>
      </div>
    );
  }
  if (!record) return <LoadingSkeleton lines={5} />;

  const verified = record.verdicts.filter((v) => v.status === "verified").length;
  const summary = record.result.findings
    .slice(0, 3)
    .map((f) => `- ${f.title}: ${f.claim}`)
    .join("\n");
  const topCash = record.result.findings
    .filter((f) => f.cash_impact && Number(f.cash_impact) !== 0)
    .sort((a, b) => Math.abs(Number(b.cash_impact)) - Math.abs(Number(a.cash_impact)))[0];
  const currency = record.result.findings[0]?.currency ?? "GHS";
  const topMove = record.result.recommended_actions[0];

  return (
    <div className="space-y-4 sm:space-y-5">
      <p className="flex flex-wrap items-center gap-2 text-[13px] text-ink/60">
        <Link href="/history" className="font-semibold text-pine-800 underline-offset-2 hover:underline">
          ← History
        </Link>
        <span className="font-mono">{params.id}</span>
        <span aria-hidden="true">·</span>
        {record.status}
        {" · "}{timeAgo((record as unknown as { created_at?: string }).created_at)}
        {record.demo_mode && <Pill tone="info">Instant review</Pill>}
        {!record.demo_mode && <Pill tone="neutral">Full AI</Pill>}
      </p>

      <section aria-label="Pilot's answer" className="ledger overflow-hidden rounded-2xl bg-pine-950 p-5 text-white shadow-pop sm:p-6">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-100">Pilot&apos;s answer</p>
        <h1 className="mt-1.5 max-w-3xl break-words text-xl font-bold leading-snug sm:text-2xl">
          {record.question}
        </h1>
        {record.result.narrative && (
          <p className="mt-2.5 max-w-3xl break-words text-[15px] leading-relaxed text-white/80">
            {record.result.narrative}
          </p>
        )}
        {topCash ? (
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-white/15 pt-4">
            <div>
              <p className="text-[13px] text-white/65">Largest cash impact · {topCash.title}</p>
              <CountUp
                amount={Number(topCash.cash_impact)}
                currency={topCash.currency ?? "GHS"}
                className="mt-0.5 block text-4xl font-bold sm:text-5xl"
              />
            </div>
            <p className="pb-1 text-sm text-white/80">
              <strong className="font-display text-xl tabular-nums">{verified}</strong>
              <span className="text-white/60">/{record.verdicts.length} verified</span>
            </p>
          </div>
        ) : (
          <p className="mt-4 border-t border-white/15 pt-4 text-sm text-white/80">
            <strong className="font-display text-xl tabular-nums">{verified}</strong>
            <span className="text-white/60">/{record.verdicts.length} findings verified against source records</span>
          </p>
        )}
      </section>

      <ShareActions title={`ProfitPilot review: ${record.question}`} text={summary || "No findings."} />

      {topMove && <TopMove action={topMove} question={record.question} currency={currency} />}

      <InvestigationPanel record={record} />

      <InsightCharts source={{ kind: "investigation", id: params.id }} question={record.question} />

      <FollowUp datasetRef={record.dataset_ref} />
    </div>
  );
}
