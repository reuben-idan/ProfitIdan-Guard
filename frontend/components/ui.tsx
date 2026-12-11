import type { ReactNode } from "react";
import { formatMoney } from "@/lib/format";

/* Shared lightweight primitives: no client JS, just consistent styling. */

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <div className={`rounded-xl border border-ink/10 bg-white shadow-card ${className}`}>
      {children}
    </div>
  );
}

const PILL_TONES: Record<string, string> = {
  ok: "bg-pine-100 text-pine-900",
  warn: "bg-gold-100 text-gold-800",
  bad: "bg-red-100 text-clay",
  info: "bg-sky-100 text-sky-900",
  neutral: "bg-ink/5 text-ink",
};

export function Pill({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: keyof typeof PILL_TONES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Live status dot: gentle ping when on, flat when off. */
export function LiveDot({ on, className = "" }: { on: boolean; className?: string }) {
  return (
    <span className={`relative inline-flex h-2 w-2 shrink-0 ${className}`} aria-hidden="true">
      {on && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pine-600 opacity-60" />}
      <span className={`relative inline-flex h-2 w-2 rounded-full ${on ? "bg-pine-600" : "bg-ink/25"}`} />
    </span>
  );
}

/** Money figure in the ledger serif with tabular numerals. */
export function Money({
  amount,
  currency,
  className = "",
}: {
  amount: string | number | null | undefined;
  currency?: string;
  className?: string;
}) {
  return <span className={`font-display tabular-nums ${className}`}>{formatMoney(amount, currency)}</span>;
}

/** Numbered step heading: serif numeral + title. */
export function Step({
  n,
  title,
  hint,
}: {
  n: string;
  title: string;
  hint?: string;
}) {
  return (
    <div>
      <h2 className="flex items-baseline gap-2.5 text-lg font-bold tracking-tight">
        <span className="font-display text-xl text-pine-700" aria-hidden="true">
          {n}
        </span>
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm leading-relaxed text-ink/70">{hint}</p>}
    </div>
  );
}

/** Friendly notice with an optional action row. Always pairs an icon with
 * text so tone never depends on color alone. */
export function Alert({
  tone = "info",
  title,
  children,
  actions,
}: {
  tone?: "info" | "ok" | "warn" | "bad";
  title?: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const tones: Record<string, { box: string; icon: string; glyph: string }> = {
    info: { box: "border-pine-700/25 bg-pine-50 text-pine-950", icon: "bg-pine-700 text-white", glyph: "i" },
    ok: { box: "border-pine-700/25 bg-pine-50 text-pine-950", icon: "bg-pine-700 text-white", glyph: "✓" },
    warn: { box: "border-gold-700/30 bg-gold-100/50 text-ink", icon: "bg-gold-700 text-white", glyph: "!" },
    bad: { box: "border-clay/25 bg-red-50 text-ink", icon: "bg-clay text-white", glyph: "!" },
  };
  const t = tones[tone];
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`rounded-xl border px-4 py-3.5 shadow-card ${t.box}`}>
      <div className="flex gap-3">
        <span aria-hidden="true" className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${t.icon}`}>
          {t.glyph}
        </span>
        <div className="min-w-0 flex-1 text-sm leading-relaxed">
          {title && <p className="font-bold">{title}</p>}
          {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
          {actions && <div className="mt-2.5 flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}

/** Small inline spinner for buttons and refresh states. */
export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

/** Labeled form field with a friendly label + hint. */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      {hint && <span className="mt-0.5 block text-xs font-normal text-ink/55">{hint}</span>}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export const btnPrimary =
  "inline-flex min-h-[48px] items-center justify-center rounded-lg bg-pine-800 px-5 py-3 text-sm font-bold text-white shadow-card transition hover:bg-pine-900 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

export const btnSoft =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg bg-pine-100 px-4 py-2.5 text-sm font-bold text-pine-900 transition hover:bg-pine-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

export const btnLight =
  "inline-flex min-h-[48px] items-center justify-center rounded-lg bg-white px-5 py-3 text-sm font-bold text-pine-900 shadow-card transition hover:bg-pine-50 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

export const btnOutline =
  "inline-flex min-h-[44px] items-center justify-center rounded-lg border border-ink/15 bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-pine-700 hover:text-pine-900 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

export const btnOutlineLight =
  "inline-flex min-h-[48px] items-center justify-center rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100";

export const inputCls =
  "min-h-[48px] w-full rounded-lg border border-ink/15 bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-ink/40 transition focus:border-pine-700";
