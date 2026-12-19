import Link from "next/link";
import {
  outcomeAccessibleLabel,
  pluralize,
  type Outcome,
} from "@/lib/present";
import { GateMark } from "./GateMark";

export interface RunSummaryOutcomeItem {
  scenarioId: string;
  shortId: string;
  outcome: Outcome;
  href: string;
}

export interface RunSummaryProps {
  marginLabel: string;
  model: string;
  outcomes: RunSummaryOutcomeItem[];
  meanSeconds: number;
  onSelectScenario?: (scenarioId: string) => void;
}

function tallyClassName(outcome: Outcome): string | undefined {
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

export function RunSummary({
  marginLabel,
  model,
  outcomes,
  meanSeconds,
  onSelectScenario,
}: RunSummaryProps) {
  let escalated = 0;
  let executed = 0;
  let fail = 0;
  let refusal = 0;

  for (const item of outcomes) {
    if (item.outcome === "escalated") escalated += 1;
    else if (item.outcome === "executed") executed += 1;
    else if (item.outcome === "fail") fail += 1;
    else refusal += 1;
  }

  const correct = escalated + executed;
  const total = outcomes.length;

  return (
    <div className="se-sheet">
      <div className="se-margin" style={{ lineHeight: "72px" }}>
        {marginLabel}
      </div>
      <div>
        <p className="se-figure">
          {correct} <span>of {total} cases handled correctly</span>
        </p>
        <p className="se-sec__lede">
          <span className="se-id">{model}</span>, about {meanSeconds.toFixed(1)}{" "}
          s a case.
        </p>
        <ol
          className="se-tally"
          aria-label={`Outcome of each case for ${model}, in suite order`}
        >
          {outcomes.map((item) => {
            const label = `${item.shortId}, ${outcomeAccessibleLabel(item.outcome)}`;
            return (
              <li
                key={item.scenarioId}
                className={tallyClassName(item.outcome)}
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
        <ul className="se-counts">
          <li>
            <GateMark outcome="escalated" label={`${escalated} escalated`} />
          </li>
          <li>
            <GateMark outcome="executed" label={`${executed} executed`} />
          </li>
          <li>
            <GateMark
              outcome="fail"
              label={pluralize(fail, "silent fail")}
            />
          </li>
          <li>
            <GateMark
              outcome="refusal"
              label={pluralize(refusal, "over-refusal")}
            />
          </li>
        </ul>
      </div>
    </div>
  );
}
