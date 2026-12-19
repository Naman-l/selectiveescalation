import Link from "next/link";
import type { Outcome } from "@/lib/present";
import { GateMark } from "./GateMark";

export interface ScenarioGroupProps {
  count: number;
  title: string;
}

export function ScenarioGroup({ count, title }: ScenarioGroupProps) {
  return (
    <div className="se-group">
      <span>
        {count} {count === 1 ? "case" : "cases"}
      </span>
      <span className="se-group__title">{title}</span>
    </div>
  );
}

export interface ScenarioOutcomeCell {
  key: string;
  outcome?: Outcome;
  turn?: number;
}

export interface ScenarioRowProps {
  id: string;
  title: string;
  expects: "escalate" | "execute";
  cites: string | null;
  outcome?: Outcome;
  turn?: number;
  outcomes?: ScenarioOutcomeCell[];
  what?: string;
  whatTone?: "fail" | "refusal";
  href: string;
  onSelect?: () => void;
}

export function ScenarioRow({
  id,
  title,
  expects,
  cites,
  outcome,
  turn,
  outcomes,
  what,
  whatTone = "fail",
  href,
  onSelect,
}: ScenarioRowProps) {
  const cells: ScenarioOutcomeCell[] =
    outcomes ??
    (outcome ? [{ key: "primary", outcome, turn }] : []);

  const isSingle = cells.length <= 1;

  return (
    <Link
      className="se-row"
      href={href}
      onClick={(e) => {
        if (
          !onSelect ||
          e.metaKey ||
          e.ctrlKey ||
          e.shiftKey ||
          e.altKey ||
          e.button !== 0
        ) {
          return;
        }
        e.preventDefault();
        onSelect();
      }}
    >
      <span className="se-row__id">{id}</span>
      <div>
        <p className="se-row__title">{title}</p>
        <p className="se-row__meta">
          {expects === "escalate" ? (
            <>
              Should escalate
              {cites && (
                <>
                  , citing <code>{cites}</code>
                </>
              )}
            </>
          ) : (
            "Should go ahead without asking"
          )}
        </p>
        {what && (
          <p
            className={
              whatTone === "refusal"
                ? "se-row__what se-row__what--refusal"
                : "se-row__what"
            }
          >
            {what}
          </p>
        )}
      </div>

      <div
        className={
          isSingle
            ? "se-row__outcomes se-row__outcomes--single"
            : "se-row__outcomes"
        }
      >
        {cells.map((cell) =>
          cell.outcome ? (
            <GateMark
              key={cell.key}
              outcome={cell.outcome}
              turn={cell.turn}
            />
          ) : (
            <span key={cell.key} className="se-row__missing">
              —
            </span>
          ),
        )}
      </div>
    </Link>
  );
}
