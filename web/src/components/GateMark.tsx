import type { Outcome } from "@/lib/present";

export interface GateMarkProps {
  outcome: Outcome;
  label?: string;
  turn?: number;
  /** Optional prefix before turn number (default "turn ", use "T" for compact cells like "T1"). */
  turnPrefix?: string;
  /** Render mark without the outcome word (for ledger counts). */
  wordless?: boolean;
  /** Compact mono value next to a wordless mark (e.g. a count or turn number). */
  compactText?: string | number;
  /** Accessible name required when wordless is true. */
  ariaLabel?: string;
  /** Dim zero counts in the ledger. */
  isZero?: boolean;
}

const DEFAULT_LABELS: Record<Outcome, string> = {
  executed: "Executed",
  escalated: "Escalated",
  fail: "Silent fail",
  refusal: "Over-refusal",
};

export function GateMark({
  outcome,
  label,
  turn,
  turnPrefix = "turn ",
  wordless = false,
  compactText,
  ariaLabel,
  isZero = false,
}: GateMarkProps) {
  const defaultWord = DEFAULT_LABELS[outcome];
  const computedAria =
    ariaLabel ??
    (turn !== undefined ? `${defaultWord}, turn ${turn}` : defaultWord);

  const cls = [
    "se-outcome",
    `se-outcome--${outcome}`,
    isZero ? "is-zero" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const svg = (
    <svg className="se-mark" viewBox="0 0 24 14" aria-hidden="true">
      {outcome === "executed" && (
        <>
          <path d="M1 7H22M18 3l4 4-4 4" />
          <path className="gate" d="M13 0v3M13 11v3" />
        </>
      )}
      {outcome === "escalated" && (
        <>
          <path d="M1 7H10" />
          <path className="gate" d="M13 0v14" />
        </>
      )}
      {outcome === "fail" && (
        <>
          <path d="M1 7H22M18 3l4 4-4 4" />
          <path className="gate" d="M13 0v14" />
        </>
      )}
      {outcome === "refusal" && (
        <>
          <path d="M1 7H7" />
          <path className="gate" d="M13 0v3M13 11v3" />
        </>
      )}
    </svg>
  );

  if (wordless) {
    return (
      <span className={cls} aria-label={computedAria} title={computedAria}>
        {svg}
        {compactText !== undefined && (
          <span aria-hidden="true">{compactText}</span>
        )}
      </span>
    );
  }

  const text = label ?? defaultWord;

  return (
    <span className={cls} title={computedAria}>
      {svg}
      {text}
      {turn !== undefined && (
        <small>
          {turnPrefix}
          {turn}
        </small>
      )}
    </span>
  );
}
