# Frontend plan (Next.js)

Next.js + TypeScript + Tailwind, talking to the FastAPI backend below.
Nothing in the UI hard-codes conclusions — every figure renders from API responses.

## Flow

Guided agentic review — Records → Question → Review — with Pilot narrating:

- `/` — guided home: a stepper (Records → Question → Review) over one focused
  card at a time. Records = demo one-tap or own-files checklist (per-file
  upload cards, business details, live snapshot + charts). Question =
  conversational composer with voice + suggestions. Review = Instant vs Full
  AI radio cards, one Run button, and an inline live run feed (cancellable,
  never a blocking modal). Draft question + mode persist locally.
- `/investigations/[id]` — Pilot's report: answer header (question, narrative
  take, largest cash impact, verified counts), share row, "your top move"
  banner with one-tap draft, findings worst-first with evidence drawers,
  insight charts, plain-language agent activity timeline, and an
  ask-a-follow-up composer that continues on the same dataset.
- `/actions` — ranked action cards with sign-as name, Approve / Reject /
  simulated Execute, WhatsApp handoff, and audit trail per action.
- `/history` — past reviews with evidence kept; `/pricing` — tiers + ROI
  calculator. Root `error.tsx` / `not-found.tsx` cover crashes and bad URLs.

## Components

- `Stepper.tsx` — guided progress with reachable-step navigation.
- `DatasetStep.tsx` — records step: demo card or session → 5 per-file
  uploaders → business details → live snapshot + charts.
- `AgentRun.tsx` — inline live run feed (staged checklist, elapsed timer,
  cancel) used by home and follow-ups.
- `FollowUp.tsx` — follow-up composer reusing the report's dataset ref.
- `InvestigationPanel.tsx` — verdict strip, findings, ranked drafts with
  review links, plain-language activity timeline.
- `FileDrop.tsx` — `KindUploader` per-dataset upload card, `KindStatus`
  progress, `ShareActions` (WhatsApp / copy / print).
- `BackendBanner.tsx` — slim retry banner, visible only when the API is down.
- `EvidenceDrawer.tsx` — finding detail: source IDs, recomputed amounts,
  TradeGuard checks. `ApprovalCard.tsx` — decision card with audit trail.
- `ui.tsx` — `Card`, `Pill`, `Alert`, `Spinner`, `Field`, `LiveDot`, `Money`,
  `Step`, button + input classes. `lib/api.ts` — typed fetch wrappers.
- Charts (`InsightCharts.tsx`, `CashOutlook.tsx`, `chartkit.tsx`), `KpiCard`,
  `VoiceInput`, `CountUp`, `EmptyState`, `LoadingSkeleton`, `VerdictBadge`,
  `TabBar` (mobile bottom nav).

## API surface (already implemented)

- GET `/health`
- POST `/uploads` `{filename, kind, content}`
- POST `/sessions` `{name}`, POST `/sessions/{id}/files`, POST `/sessions/{id}/meta`, GET `/sessions/{id}`
- GET `/sessions/{id}/snapshot`, GET `/sessions/{id}/charts` (`demo` = bundled data)
- POST `/investigations` `{question, data_dir?}` -> `{result, verdicts}`
- GET `/investigations/{id}`, GET `/investigations/{id}/charts`
- POST `/actions` `{type, target, amount, verified_amount, finding_ref?}`
- POST `/actions/{id}/approve|reject` `{approved_by}`
- POST `/actions/{id}/execute` (simulated)
- GET `/actions`, GET `/actions/{id}/audit`

## Notes

- Backend must enable CORS for the dev frontend origin before integration.
- Keep all money as strings end-to-end; format with `Intl.NumberFormat`.
