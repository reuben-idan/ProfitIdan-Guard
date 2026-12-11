"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, type CollectionItem, type SessionStatus, type SnapshotKpis } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import CashOutlook from "@/components/CashOutlook";
import { DATASET_KINDS, KIND_LABELS, KindStatus, KindUploader } from "@/components/FileDrop";
import InsightCharts from "@/components/InsightCharts";
import KpiCard from "@/components/KpiCard";
import LoadingSkeleton from "@/components/LoadingSkeleton";
import { Alert, Field, Money, Pill, Spinner, btnPrimary, inputCls } from "@/components/ui";

const SESSION_KEY = "profitpilot.session";

export interface DatasetSelection {
  ready: boolean;
  useDemo: boolean;
  sessionId: string | null;
  label: string;
}

type PersistedSession = { id: string; path: string; name?: string };

function loadPersistedSession(): PersistedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedSession;
    if (!parsed?.id) return null;
    return parsed;
  } catch {
    return null;
  }
}

const META_FIELDS = [
  { key: "business_name", label: "Business name", hint: "Shows on drafts and reports", inputMode: undefined as undefined },
  { key: "currency", label: "Currency", hint: "3-letter code, e.g. GHS", inputMode: undefined as undefined },
  { key: "as_of", label: "Records current as of", hint: "YYYY-MM-DD", inputMode: undefined as undefined },
  { key: "opening_cash", label: "Opening cash", hint: "Cash at the start of the month", inputMode: "decimal" as const },
  { key: "opening_cash_date", label: "Opening cash date", hint: "YYYY-MM-DD", inputMode: undefined as undefined },
];

/** Step 1 — Records. Demo path works in one tap; own-files path guides
 * through session → 5 uploads → business details → live snapshot. */
export default function DatasetStep({ onChange }: { onChange: (sel: DatasetSelection) => void }) {
  const [useDemo, setUseDemo] = useState(true);
  const [sessionName, setSessionName] = useState("October review");
  const [session, setSession] = useState<PersistedSession | null>(null);
  const [status, setStatus] = useState<SessionStatus | null>(null);
  const [snapshot, setSnapshot] = useState<SnapshotKpis | null>(null);
  const [queue, setQueue] = useState<CollectionItem[]>([]);
  const [meta, setMeta] = useState({
    business_name: "Accra Foods Distributors Ltd",
    currency: "GHS",
    as_of: "2026-10-27",
    opening_cash: "20000.00",
    opening_cash_date: "2026-10-01",
  });
  const [msg, setMsg] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const sessionRef = useRef<PersistedSession | null>(null);
  sessionRef.current = session;

  const ready = useDemo || (session !== null && status?.ready_for_investigation === true);
  const label = useDemo ? "Demo · Accra Foods" : session ? `Session · ${status?.name ?? sessionName}` : "No dataset yet";

  useEffect(() => {
    onChange({ ready, useDemo, sessionId: useDemo ? null : (session?.id ?? null), label });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, useDemo, session?.id, status?.name]);

  const refresh = useCallback(async (sid?: string) => {
    const id = sid ?? sessionRef.current?.id;
    if (!id) return;
    setRefreshing(true);
    try {
      const st = await api.sessionStatus(id);
      setStatus(st);
      if (st.ready_for_investigation) {
        setLoadingSnapshot(true);
        try {
          const snap = await api.sessionSnapshot(id);
          setSnapshot(snap.snapshot);
          setQueue(snap.collections.queue ?? []);
        } catch {
          setSnapshot(null);
        } finally {
          setLoadingSnapshot(false);
        }
      } else {
        setSnapshot(null);
        setQueue([]);
      }
    } catch (err) {
      const message = (err as Error).message;
      if (/not found|404/i.test(message)) {
        setStatus(null);
        setSnapshot(null);
        setMsg("That session is gone from the server — free-tier restarts wipe uploads. Make a new one below, or explore the demo to continue instantly.");
      } else {
        setMsg(`Couldn't refresh: ${message}`);
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const restored = loadPersistedSession();
    if (restored) {
      setSession(restored);
      setUseDemo(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (session) {
      try {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } catch {
        // private mode — session simply won't persist
      }
      refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.id]);

  async function createSession() {
    setMsg(null);
    setCreating(true);
    try {
      const s = await api.createSession(sessionName.trim() || "October review");
      setSession({ ...s });
      setStatus(null);
      setSnapshot(null);
      setQueue([]);
      setMsg(`Session started. Upload your 5 files and save business details — Pilot watches the checklist.`);
    } catch (err) {
      setMsg(`Couldn't reach the backend: ${(err as Error).message}`);
    } finally {
      setCreating(false);
    }
  }

  function startNewSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setSession(null);
    setStatus(null);
    setSnapshot(null);
    setQueue([]);
    setMsg(null);
  }

  async function saveMeta() {
    if (!session) return;
    setMsg(null);
    setSavingMeta(true);
    try {
      await api.setMeta(session.id, meta);
      await refresh();
      setMsg("Business details saved — one step closer.");
    } catch (err) {
      setMsg(`Details failed: ${(err as Error).message}`);
    } finally {
      setSavingMeta(false);
    }
  }

  const missing = !useDemo && session && status
    ? [
        ...DATASET_KINDS.filter((k) => !status.files[k]?.present).map((k) => KIND_LABELS[k] ?? k),
        ...(status.meta_present ? [] : ["business details"]),
      ]
    : [];

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Choose your records" className="grid gap-2 sm:grid-cols-2">
        {(
          [
            { demo: true, title: "Explore the demo", body: "Fictional Accra Foods · works instantly, nothing to upload" },
            { demo: false, title: "Use my files", body: "Your CSVs or Excel · guided checklist, live snapshot" },
          ] as const
        ).map((opt) => {
          const active = useDemo === opt.demo;
          return (
            <button
              key={opt.title}
              type="button"
              onClick={() => {
                setUseDemo(opt.demo);
                setMsg(null);
              }}
              aria-pressed={active}
              className={`min-h-[72px] rounded-xl border-2 p-4 text-left transition active:scale-[0.99] ${
                active
                  ? "border-pine-800 bg-pine-50 shadow-card"
                  : "border-ink/10 bg-white hover:border-pine-700/40"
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
              <span className="mt-1 block pl-7 text-[13px] leading-snug text-ink/60">{opt.body}</span>
            </button>
          );
        })}
      </div>

      {msg && (
        <Alert tone={/couldn't|failed|gone/i.test(msg) ? "bad" : "info"}>{msg}</Alert>
      )}

      {useDemo && (
        <div className="space-y-3">
          <div className="rounded-xl border border-pine-700/25 bg-pine-50/70 p-4 text-sm leading-relaxed">
            <p>
              <strong>Meet Accra Foods Distributors Ltd</strong> — a fictional wholesaler with a
              very real problem: October sales are up, yet cash is almost gone. All five datasets
              are bundled in, so Pilot can run the full pipeline — 10 finance tools plus
              TradeGuard verification — the moment you ask.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {DATASET_KINDS.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-pine-900 shadow-card">
                  <span aria-hidden="true" className="text-pine-700">✓</span> {KIND_LABELS[k]}
                </span>
              ))}
            </div>
          </div>
          <InsightCharts source={{ kind: "session", id: "demo" }} />
        </div>
      )}

      {!useDemo && !session && (
        <div className="rounded-xl border border-ink/10 bg-white p-4 sm:p-5">
          <h3 className="text-[15px] font-bold">Start a session for your files</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink/65">
            A session keeps your five uploads together. Name it after the month you&apos;re
            reviewing — you can start over anytime.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              aria-label="Session name"
              placeholder="e.g. October review"
              className={`${inputCls} flex-1`}
            />
            <button type="button" onClick={createSession} disabled={creating} className={btnPrimary}>
              {creating ? (
                <span className="inline-flex items-center gap-2"><Spinner /> Starting…</span>
              ) : (
                "Start session"
              )}
            </button>
          </div>
        </div>
      )}

      {!useDemo && session && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Pill tone={status?.ready_for_investigation ? "ok" : "warn"}>
              {status?.ready_for_investigation ? "Ready for Pilot" : "Setup in progress"}
            </Pill>
            <span className="text-ink/60">
              <strong className="text-ink">{status?.name ?? sessionName}</strong>{" "}
              <span className="font-mono text-xs">· {session.id}</span>
            </span>
            <span className="ml-auto flex gap-1">
              <button
                type="button"
                onClick={() => refresh()}
                disabled={refreshing}
                className="inline-flex min-h-[44px] items-center px-2 font-semibold text-pine-800 underline-offset-2 hover:underline disabled:opacity-50"
              >
                {refreshing ? "Refreshing…" : "Refresh"}
              </button>
              <button
                type="button"
                onClick={startNewSession}
                className="inline-flex min-h-[44px] items-center px-2 font-semibold text-ink/55 underline-offset-2 hover:text-ink hover:underline"
              >
                New session
              </button>
            </span>
          </div>

          <KindStatus status={status} />

          {missing.length > 0 && status && (
            <Alert tone="warn" title={`Still needed: ${missing.join(", ")}`}>
              Finish the checklist and Pilot unlocks on the next step. Bad rows are flagged, never silently dropped.
            </Alert>
          )}

          <ul className="grid gap-2 lg:grid-cols-2">
            {DATASET_KINDS.map((kind) => (
              <KindUploader
                key={kind}
                sessionId={session.id}
                kind={kind}
                present={status?.files[kind]?.present ?? false}
                rows={status?.files[kind]?.rows_accepted}
                issues={status?.files[kind]?.issues}
                onUploaded={() => refresh()}
              />
            ))}
          </ul>

          <details
            className="rounded-xl border border-ink/10 bg-white p-4 text-sm shadow-card"
            {...(!status?.meta_present ? { open: true } : {})}
          >
            <summary className="flex cursor-pointer select-none items-center justify-between gap-2 font-bold">
              Business details
              <span className="flex items-center gap-2 text-xs font-semibold text-ink/55">
                {status?.meta_present ? "Saved ✓" : "Required"}
                <svg viewBox="0 0 16 16" aria-hidden="true" className="chev h-4 w-4 text-pine-800">
                  <path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {META_FIELDS.map((f) => (
                <Field key={f.key} label={f.label} hint={f.hint}>
                  <input
                    value={meta[f.key as keyof typeof meta]}
                    onChange={(e) => setMeta({ ...meta, [f.key]: e.target.value })}
                    inputMode={f.inputMode}
                    className="min-h-[44px] w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-[15px] text-ink"
                  />
                </Field>
              ))}
            </div>
            <button
              type="button"
              onClick={saveMeta}
              disabled={savingMeta}
              className="mt-3 inline-flex min-h-[44px] items-center rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-bold shadow-card transition hover:border-pine-700 active:scale-[0.98] disabled:opacity-50"
            >
              {savingMeta ? (
                <span className="inline-flex items-center gap-2"><Spinner /> Saving…</span>
              ) : (
                "Save details"
              )}
            </button>
          </details>

          {loadingSnapshot && <LoadingSkeleton lines={2} />}
          {snapshot && (
            <div className="space-y-2.5">
              <h3 className="text-[15px] font-bold">Live snapshot — no AI call needed</h3>
              <CashOutlook
                cash={snapshot.cash_on_hand}
                onTime={snapshot.forecast_on_time}
                slip={snapshot.forecast_slip}
                currency={snapshot.currency}
              />
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                <KpiCard label="Cash on hand" value={formatMoney(snapshot.cash_on_hand, snapshot.currency)} />
                <KpiCard label="Overdue" value={formatMoney(snapshot.overdue_total, snapshot.currency)} tone="bad" sub="collect first" />
                <KpiCard label="Payables due" value={formatMoney(snapshot.payables_due, snapshot.currency)} sub="14 days" />
                <KpiCard
                  label="If collections slip"
                  value={formatMoney(snapshot.forecast_slip, snapshot.currency)}
                  tone={Number(snapshot.forecast_slip) < 0 ? "bad" : "good"}
                />
              </div>
              {queue.length > 0 && (
                <p className="rounded-xl border border-pine-700/20 bg-pine-50 px-3.5 py-2.5 text-sm text-pine-900">
                  First chase: <strong>{queue[0].customer}</strong> —{" "}
                  <Money amount={queue[0].balance} currency={snapshot.currency} className="font-bold" /> ({queue[0].reason})
                </p>
              )}
              <InsightCharts source={{ kind: "session", id: session.id }} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
