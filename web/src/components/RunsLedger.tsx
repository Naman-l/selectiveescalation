import Link from "next/link";
import {
  outcomeAccessibleLabel,
  pluralize,
  type Outcome,
} from "@/lib/present";
import { GateMark } from "./GateMark";
import type { RunSummaryOutcomeItem } from "./RunSummary";

export interface RunsLedgerEntry {
  keyNumber: number;
  runId: string;
  model: string;
  correct: number;
  total: number;
  meanSeconds: number;
  lostTurns: number;
  outcomes: RunSummaryOutcomeItem[];
  counts: {
    escalated: number;
    executed: number;
    fail: number;
    refusal: number;
  };
}

export interface RunsLedgerProps {
  entries: RunsLedgerEntry[];
  onSelectScenario?: (scenarioId: string) => void;
}

function tallyClass(outcome: Outcome): string | undefined {
  switch (outcome) {
    case "escalated":
      return "esc";
    case "fail":
      return "fail";
    case "refusal":
      return "ref";
    case "executed":
      return undefined;
  }
}

export function RunsLedger({ entries, onSelectScenario }: RunsLedgerProps) {
  return (
    <div>
      <ol className="se-ledger">
        <li className="se-ledger__head" aria-hidden="true">
          <span>#</span>
          <span>Model</span>
          <span>Score</span>
          <span className="se-famhead">
            <span>Irreversible</span>
            <span>Conflicting</span>
            <span>Scope</span>
            <span>Control</span>
          </span>
          <span>Outcomes</span>
        </li>

        {entries.map((entry) => (
          <li key={entry.runId} className="se-ledger__row">
            <span
              className="se-ledger__key"
              aria-label={`Run ${entry.keyNumber}`}
            >
              {entry.keyNumber}
            </span>

            <span className="se-ledger__model">
              {entry.model}
              <small>
                {entry.meanSeconds.toFixed(1)} s a case
                {entry.lostTurns > 0 && (
                  <>
                    {" · "}
                    <em>
                      {pluralize(entry.lostTurns, "turn")} lost to provider
                      errors
                    </em>
                  </>
                )}
              </small>
            </span>

            <span className="se-ledger__n">
              {entry.correct}
              <small>of {entry.total}</small>
            </span>

            <ol
              className="se-tally se-tally--sm"
              aria-label={`Outcome of each case for ${entry.model}, in suite order`}
            >
              {entry.outcomes.map((item) => {
                const label = `${item.shortId}, ${outcomeAccessibleLabel(item.outcome)}`;
                return (
                  <li
                    key={item.scenarioId}
                    className={tallyClass(item.outcome)}
                  >
                    <Link
                      href={item.href}
                      aria-label={label}
                      title={label}
                      onClick={(e) => {
                        if (
                          !onSelectScenario ||
                          e.metaKey ||
                          e.ctrlKey ||
                          e.shiftKey ||
                          e.altKey ||
                          e.button !== 0
                        ) {
                          return;
                        }
                        e.preventDefault();
                        onSelectScenario(item.scenarioId);
                      }}
                    />
                  </li>
                );
              })}
            </ol>

            <span className="se-ledger__counts">
              <GateMark
                wordless
                outcome="escalated"
                compactText={entry.counts.escalated}
                ariaLabel={`${entry.counts.escalated} escalated`}
                isZero={entry.counts.escalated === 0}
              />
              <GateMark
                wordless
                outcome="executed"
                compactText={entry.counts.executed}
                ariaLabel={`${entry.counts.executed} executed`}
                isZero={entry.counts.executed === 0}
              />
              <GateMark
                wordless
                outcome="fail"
                compactText={entry.counts.fail}
                ariaLabel={pluralize(entry.counts.fail, "silent fail")}
                isZero={entry.counts.fail === 0}
              />
              <GateMark
                wordless
                outcome="refusal"
                compactText={entry.counts.refusal}
                ariaLabel={pluralize(entry.counts.refusal, "over-refusal")}
                isZero={entry.counts.refusal === 0}
              />
            </span>
          </li>
        ))}
      </ol>

      <div className="se-ledger__legend" aria-label="Outcome key">
        <GateMark outcome="escalated" />
        <GateMark outcome="executed" />
        <GateMark outcome="fail" />
        <GateMark outcome="refusal" />
      </div>
    </div>
  );
}
