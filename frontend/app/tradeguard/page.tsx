"use client";

import { useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");

type TradeGuardResult = {
  completed: boolean;
  demo_mode: boolean;
  agents: Array<{ name: string; status: string; output?: Record<string, unknown>; calculation?: Record<string, unknown>; verified_evidence?: Array<{ id: string; document: string; supports: string }>; missing_evidence?: string[]; confidence?: string }>;
  orchestrator: { name: string; handoffs: string[]; status: string };
  report: {
    transaction_id: string;
    status: string;
    summary: string;
    findings: Array<{ title: string; severity: string; evidence_ids: string[]; verdict: string }>;
    recommended_action: { type: string; target: string; reason: string; requires_approval: boolean };
  };
  trace: { trace_id: string; tool_calls: Array<{ tool: string; status: string }> };
};

export default function TradeGuardPage() {
  const [transactionId, setTransactionId] = useState("DH-2026-001");
  const [result, setResult] = useState<TradeGuardResult | null>(null);
  const [approvedBy, setApprovedBy] = useState("");
  const [approval, setApproval] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function investigate() {
    setBusy(true);
    setError(null);
    setApproval(null);
    try {
      const response = await fetch(`${API}/tradeguard/investigate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transaction_id: transactionId }),
      });
      if (!response.ok) throw new Error(await response.text());
      setResult(await response.json() as TradeGuardResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run the investigation");
    } finally {
      setBusy(false);
    }
  }

  async function approve() {
    if (!result || !approvedBy.trim()) return;
    setError(null);
    try {
      const response = await fetch(`${API}/tradeguard/investigate/${encodeURIComponent(result.report.transaction_id)}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved_by: approvedBy.trim() }),
      });
      if (!response.ok) throw new Error(await response.text());
      setApproval((await response.json()).approved_action);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
    }
  }

  return (
    <div className="space-y-6">
      <section className="ledger rounded-2xl bg-pine-950 px-5 py-8 text-white shadow-pop sm:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-100">Microsoft AI Agent Hackathon</p>
        <h1 className="mt-2 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-5xl">TradeGuard AI</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
          A model-free demonstration of three specialist-agent handoffs: reconcile the records, surface missing evidence, and leave the resolution under human control.
        </p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            value={transactionId}
            onChange={(event) => setTransactionId(event.target.value)}
            className="min-h-[44px] rounded-lg border border-white/20 bg-white/10 px-4 text-sm text-white outline-none placeholder:text-white/50"
            aria-label="Transaction ID"
          />
          <button
            onClick={investigate}
            disabled={busy}
            className="min-h-[44px] rounded-lg bg-gold-100 px-5 text-sm font-bold text-pine-950 transition active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? "Investigating…" : "Run investigation"}
          </button>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      {result && (
        <>
          <section className="grid gap-3 md:grid-cols-3">
            {result.agents.map((agent, index) => (
              <article key={agent.name} className="rounded-2xl border border-ink/10 bg-white p-4 shadow-card">
                <p className="text-xs font-bold uppercase tracking-wider text-pine-700">Agent {index + 1}</p>
                <h2 className="mt-1 font-bold">{agent.name}</h2>
                {agent.calculation && (
                  <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                    <div className="rounded-lg bg-mist p-3"><p className="text-ink/55">Expected</p><p className="font-display text-xl font-bold">{String(agent.calculation.expected)} bags</p></div>
                    <div className="rounded-lg bg-mist p-3"><p className="text-ink/55">Received</p><p className="font-display text-xl font-bold">{String(agent.calculation.received)} bags</p></div>
                    <div className="col-span-2 rounded-lg bg-clay/10 p-3"><p className="text-clay text-xs font-bold">Discrepancy</p><p className="font-display text-2xl font-bold text-clay">{String(agent.calculation.discrepancy)} bags</p></div>
                  </div>
                )}
                {agent.output && <p className="mt-3 text-sm text-ink/65">Structured {String(agent.output.commodity)} transaction record prepared.</p>}
                {agent.missing_evidence && (
                  <ul className="mt-3 space-y-1 text-sm text-ink/65">
                    {agent.missing_evidence.map((item) => <li key={item}>• {item}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-clay">Pending human review</p>
                <h2 className="mt-1 text-xl font-bold">{result.report.transaction_id}</h2>
              </div>
              <span className="rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-800">Medium confidence</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-ink/75">{result.report.summary}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {result.report.findings.map((finding) => (
                <article key={finding.title} className="rounded-xl border border-ink/10 p-3">
                  <p className="text-xs font-bold uppercase text-pine-700">{finding.verdict}</p>
                  <p className="mt-1 text-sm font-bold">{finding.title}</p>
                  <p className="mt-1 text-xs text-ink/55">{finding.evidence_ids.join(" · ")}</p>
                </article>
              ))}
            </div>
            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="text-sm font-bold">Recommended next action</p>
              <p className="mt-1 text-sm text-ink/65">{result.report.recommended_action.reason}</p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  value={approvedBy}
                  onChange={(event) => setApprovedBy(event.target.value)}
                  placeholder="Reviewer name"
                  className="min-h-[44px] rounded-lg border border-ink/15 px-4 text-sm"
                  aria-label="Reviewer name"
                />
                <button
                  onClick={approve}
                  disabled={!approvedBy.trim()}
                  className="min-h-[44px] rounded-lg bg-pine-800 px-5 text-sm font-bold text-white disabled:opacity-40"
                >
                  Approve evidence request
                </button>
              </div>
              {approval && <p role="status" className="mt-3 rounded-lg bg-pine-50 px-3 py-2 text-sm text-pine-900">{approval}</p>}
            </div>
          </section>

          <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-card">
            <h2 className="font-bold">Execution trace</h2>
            <p className="mt-1 text-xs text-ink/55">{result.trace.trace_id}</p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2">
              {result.trace.tool_calls.map((call, index) => (
                <li key={call.tool} className="flex items-center gap-2 rounded-lg bg-mist px-3 py-2 text-xs">
                  <span className="font-bold text-pine-700">{index + 1}</span>
                  <span className="font-mono">{call.tool}</span>
                  <span className="ml-auto text-pine-700">{call.status}</span>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  );
}
