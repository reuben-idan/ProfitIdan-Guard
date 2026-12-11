"use client";

import { useRef, useState } from "react";
import { api, whatsappLink, type SessionStatus } from "@/lib/api";
import { btnOutline, btnPrimary } from "./ui";

export const DATASET_KINDS = ["invoices", "supplier_bills", "bank", "sales", "inventory"] as const;

function bufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export const KIND_LABELS: Record<string, string> = {
  invoices: "Customer invoices",
  supplier_bills: "Supplier bills",
  bank: "Bank statement",
  sales: "Sales lines",
  inventory: "Stock on hand",
};

const KIND_HELP: Record<string, string> = {
  invoices: "Who owes you, and what they paid",
  supplier_bills: "Who you owe, and what you paid",
  bank: "Money in and out, with references",
  sales: "What sold, at what price",
  inventory: "What sits in the store, at what cost",
};

export function KindStatus({ status }: { status: SessionStatus | null }) {
  if (!status) return null;
  const done = DATASET_KINDS.filter((k) => status.files[k]?.present).length;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <p className="font-bold">
          {done} of {DATASET_KINDS.length} files ready
        </p>
        <p className="text-xs text-ink/55">
          {status.meta_present ? "Business details saved ✓" : "Business details still needed"}
        </p>
      </div>
      <div
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10"
        role="img"
        aria-label={`${done} of ${DATASET_KINDS.length} files uploaded`}
      >
        <div
          className="h-full rounded-full bg-pine-600 transition-all"
          style={{ width: `${(done / DATASET_KINDS.length) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** One friendly upload card per dataset kind: drop a file (or pick one),
 * grab a CSV template, see row counts and flagged issues inline. */
export function KindUploader({
  sessionId,
  kind,
  present,
  rows,
  issues,
  onUploaded,
}: {
  sessionId: string;
  kind: string;
  present: boolean;
  rows?: number;
  issues?: string[];
  onUploaded: () => void;
}) {
  const [report, setReport] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const issueCount = issues?.length ?? 0;

  async function handleFile(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    setReport(null);
    setRejected(false);
    try {
      const isWorkbook = /\.xlsx$/i.test(file.name);
      const content = isWorkbook ? "" : await file.text();
      const contentBase64 = isWorkbook ? bufferToBase64(await file.arrayBuffer()) : undefined;
      const res = await api.uploadFile(sessionId, file.name, kind, content, contentBase64);
      const bad = res.status === "rejected";
      setRejected(bad);
      setReport(
        bad
          ? `Couldn't use that file — ${res.issues.slice(0, 2).join("; ") || "see issues"}. Fix and try again; your last good file is kept.`
          : `${res.rows_accepted} rows saved${res.issues.length > 0 ? ` — ${res.issues.length} row${res.issues.length === 1 ? "" : "s"} flagged for a look` : ", no issues"}.`
      );
      onUploaded();
    } catch (err) {
      setRejected(true);
      setReport(`Upload failed: ${(err as Error).message}`);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function downloadTemplate() {
    try {
      const t = await api.template(kind);
      const blob = new Blob([t.content], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = t.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRejected(true);
      setReport(`Template failed: ${(err as Error).message}`);
    }
  }

  return (
    <li
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      className={`rounded-xl border p-3.5 text-sm transition ${
        dragOver
          ? "border-pine-700 bg-pine-50"
          : present
            ? "border-pine-700/25 bg-pine-50/60"
            : "border-ink/10 bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            present ? "bg-pine-700 text-white" : "bg-ink/10 text-ink/50"
          }`}
        >
          {present ? "✓" : "·"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-bold leading-tight">{KIND_LABELS[kind] ?? kind}</p>
          <p className="mt-0.5 text-xs leading-snug text-ink/55">{KIND_HELP[kind]}</p>
          {present ? (
            <p className="mt-1 text-xs font-medium text-ink/75">
              {rows ?? 0} rows
              {issueCount > 0 && (
                <span className="text-gold-800"> · {issueCount} flagged — kept, never dropped</span>
              )}
            </p>
          ) : (
            <p className="mt-1 text-xs text-ink/45">Waiting for your file</p>
          )}
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2 pl-9">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex min-h-[40px] items-center rounded-lg bg-pine-800 px-4 py-1.5 text-[13px] font-bold text-white transition hover:bg-pine-900 active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? "Uploading…" : present ? "Replace file" : "Choose file"}
        </button>
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex min-h-[40px] items-center rounded-lg border border-ink/15 bg-white px-3.5 py-1.5 text-[13px] font-semibold transition hover:border-pine-700 active:scale-[0.98]"
        >
          CSV template
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.tsv,.tab,.json,.xlsx,text/csv,text/tab-separated-values,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={busy}
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="sr-only"
          aria-label={`Upload ${KIND_LABELS[kind] ?? kind} file`}
        />
      </div>
      {report && (
        <p
          role="status"
          className={`mt-2 rounded-lg px-3 py-2 text-[13px] font-medium leading-snug ${
            rejected ? "bg-red-50 text-clay" : "bg-white/80 text-ink"
          }`}
        >
          {report}
        </p>
      )}
    </li>
  );
}

export function ShareActions({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <div className="no-print flex flex-wrap gap-2">
      <a
        href={whatsappLink(`${title}\n${text}`)}
        target="_blank"
        rel="noreferrer"
        className={btnPrimary}
      >
        Share on WhatsApp
      </a>
      <button type="button" onClick={copy} className={btnOutline}>
        {copied ? "Copied ✓" : "Copy summary"}
      </button>
      <button type="button" onClick={() => window.print()} className={btnOutline}>
        Print / PDF
      </button>
    </div>
  );
}
