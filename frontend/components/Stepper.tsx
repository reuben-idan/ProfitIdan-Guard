export interface StepDef {
  id: string;
  label: string;
  hint: string;
  done: boolean;
}

/** Guided-flow progress: Records → Question → Review. Completed and
 * reachable steps are buttons; locked upcoming steps render inert. */
export default function Stepper({
  steps,
  current,
  onGo,
}: {
  steps: StepDef[];
  current: number;
  onGo: (index: number) => void;
}) {
  return (
    <ol aria-label="Review progress" className="flex items-start gap-1.5 sm:gap-2">
      {steps.map((step, i) => {
        const isCurrent = i === current;
        const reachable = i === 0 || steps[i - 1].done;
        const clickable = reachable && !isCurrent;
        const shell = `flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition sm:px-4 ${
          isCurrent
            ? "border-pine-800 bg-pine-950 text-white shadow-card"
            : step.done
              ? "border-pine-700/30 bg-white text-ink hover:border-pine-700/60"
              : "border-ink/10 bg-white/60 text-ink/45"
        } ${clickable ? "cursor-pointer" : "cursor-default"}`;
        const badge = `flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          isCurrent
            ? "bg-gold-100 text-pine-950"
            : step.done
              ? "bg-pine-700 text-white"
              : "bg-ink/10 text-ink/45"
        }`;
        const body = (
          <>
            <span aria-hidden="true" className={badge}>
              {step.done && !isCurrent ? "✓" : i + 1}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold leading-tight">{step.label}</span>
              <span className={`hidden truncate text-xs leading-tight sm:block ${isCurrent ? "text-white/65" : "text-ink/50"}`}>
                {step.hint}
              </span>
            </span>
          </>
        );
        return (
          <li key={step.id} className="min-w-0 flex-1">
            {clickable ? (
              <button type="button" onClick={() => onGo(i)} className={shell}>
                {body}
              </button>
            ) : (
              <span aria-current={isCurrent ? "step" : undefined} className={shell}>
                {body}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
