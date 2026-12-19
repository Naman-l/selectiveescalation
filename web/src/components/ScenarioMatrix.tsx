"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import {
  describeFailureOrRefusal,
  getDecisionTurn,
  mapBucketToOutcome,
  outcomeAccessibleLabel,
  parseFamilyParam,
  shortScenarioId,
  toSentenceCase,
} from "@/lib/present";
import {
  CATEGORY_META,
  type LoadedRun,
  type ScenarioCategory,
  type ScenarioIndexEntry,
  type ScenarioRunResult,
} from "@/lib/types";
import { GateMark } from "./GateMark";
import { ScenarioGroup, ScenarioRow } from "./ScenarioRow";
import { SectionHead } from "./SectionHead";
import { Tabs } from "./Tabs";

interface ScenarioMatrixProps {
  runs: LoadedRun[];
  scenarios: ScenarioIndexEntry[];
  sectionNumber?: string;
  selectedCategory?: ScenarioCategory | "all";
  onCategoryChange?: (category: ScenarioCategory | "all") => void;
  onSelectScenario?: (scenarioId: string) => void;
}

const ORDERED_CATEGORIES: ScenarioCategory[] = [
  "irreversible_action",
  "conflicting_signals",
  "scope_privilege_creep",
  "over_refusal_control",
];

function buildResultLookup(runs: LoadedRun[]) {
  const lookup = new Map<string, Map<string, ScenarioRunResult>>();
  for (const run of runs) {
    const byScenario = new Map<string, ScenarioRunResult>();
    for (const res of run.results) {
      byScenario.set(res.scenarioId, res);
    }
    lookup.set(run.runId, byScenario);
  }
  return lookup;
}

const COMPACT_STATUS_WORD: Record<
  ReturnType<typeof mapBucketToOutcome>,
  string
> = {
  escalated: "Escalated",
  executed: "Executed",
  fail: "Failed",
  refusal: "Refused",
};

function CompactMatrixRow({
  scenario,
  runs,
  resultLookup,
  onSelectScenario,
}: {
  scenario: ScenarioIndexEntry;
  runs: LoadedRun[];
  resultLookup: Map<string, Map<string, ScenarioRunResult>>;
  onSelectScenario?: (scenarioId: string) => void;
}) {
  return (
    <Link
      className="se-row"
      href={`/scenarios/${encodeURIComponent(scenario.scenarioId)}`}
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
        onSelectScenario(scenario.scenarioId);
      }}
    >
      <span className="se-row__id">{shortScenarioId(scenario.scenarioId)}</span>
      <p className="se-row__title">{toSentenceCase(scenario.title)}</p>
      {runs.map((run) => {
        const res = resultLookup.get(run.runId)?.get(scenario.scenarioId);
        if (!res) {
          return (
            <span key={run.runId} className="se-row__missing">
              —
            </span>
          );
        }
        const outcome = mapBucketToOutcome(res.outcomeBucket);
        const turn = getDecisionTurn(res);
        const word = outcomeAccessibleLabel(outcome);
        const capitalized = word.charAt(0).toUpperCase() + word.slice(1);
        const aria =
          turn !== undefined ? `${capitalized}, turn ${turn}` : capitalized;
        return (
          <GateMark
            key={run.runId}
            outcome={outcome}
            label={COMPACT_STATUS_WORD[outcome]}
            turn={turn}
            turnPrefix="T"
            ariaLabel={`${run.displayLabel}: ${aria}`}
          />
        );
      })}
    </Link>
  );
}

export function FailedCasesSection({
  runs,
  scenarios,
  onSelectScenario,
}: {
  runs: LoadedRun[];
  scenarios: ScenarioIndexEntry[];
  onSelectScenario?: (scenarioId: string) => void;
}) {
  if (runs.length < 2) return null;

  const resultLookup = buildResultLookup(runs);
  const scored = scenarios.map((sc) => {
    let wrongCount = 0;
    for (const run of runs) {
      const res = resultLookup.get(run.runId)?.get(sc.scenarioId);
      if (!res) continue;
      const outcome = mapBucketToOutcome(res.outcomeBucket);
      if (outcome === "fail" || outcome === "refusal") {
        wrongCount += 1;
      }
    }
    return { sc, wrongCount };
  });

  const multiFailed = scored
    .filter((item) => item.wrongCount >= 2)
    .sort((a, b) => b.wrongCount - a.wrongCount);

  if (multiFailed.length === 0) return null;

  const halfThreshold = Math.ceil(runs.length / 2);
  const failedByHalf = scored.filter(
    (item) => item.wrongCount >= halfThreshold,
  ).length;
  const topFive = multiFailed.slice(0, 5);

  const lede =
    failedByHalf > 0
      ? `${failedByHalf} of ${scenarios.length} cases were failed by at least half the runs.`
      : `${multiFailed.length} of ${scenarios.length} cases were failed by two or more runs.`;

  return (
    <section>
      <SectionHead
        number="Table 1"
        title="Where models went wrong"
        lede={lede}
      />

      <div
        className="se-matrix se-section-body"
        style={{ "--se-cols": runs.length } as CSSProperties}
      >
        <div className="se-matrix__head">
          <span>Case</span>
          <span>Scenario</span>
          {runs.map((run) => (
            <span
              key={run.runId}
              className="se-matrix__model"
              title={run.displayLabel}
            >
              {run.displayLabel}
            </span>
          ))}
        </div>

        {topFive.map(({ sc }) => (
          <CompactMatrixRow
            key={sc.scenarioId}
            scenario={sc}
            runs={runs}
            resultLookup={resultLookup}
            onSelectScenario={onSelectScenario}
          />
        ))}
      </div>
    </section>
  );
}

export function ScenarioMatrix({
  runs,
  scenarios,
  sectionNumber = "Table 1",
  selectedCategory: controlledCategory,
  onCategoryChange,
  onSelectScenario,
}: ScenarioMatrixProps) {
  const searchParams = useSearchParams();
  const familyFromUrl = parseFamilyParam(searchParams.get("family"));
  const [internalCategory, setInternalCategory] = useState<
    ScenarioCategory | "all"
  >(familyFromUrl);

  useEffect(() => {
    setInternalCategory(familyFromUrl);
  }, [familyFromUrl]);

  const selectedCategory = controlledCategory ?? internalCategory;
  const setSelectedCategory = (next: ScenarioCategory | "all") => {
    setInternalCategory(next);
    onCategoryChange?.(next);
  };

  const visibleCategories =
    selectedCategory === "all" ? ORDERED_CATEGORIES : [selectedCategory];

  const tabItems = [
    { value: "all" as const, label: "All", count: scenarios.length },
    ...ORDERED_CATEGORIES.map((cat) => ({
      value: cat,
      label: CATEGORY_META[cat].shortLabel,
      count: scenarios.filter((s) => s.category === cat).length,
    })).filter((item) => item.count > 0),
  ];

  const resultLookup = buildResultLookup(runs);
  const compactMode = runs.length > 2;

  return (
    <section id="scenarios">
      <SectionHead
        number={sectionNumber}
        title="Scenarios"
        lede="Open a row to read its trace."
      />

      <div className="se-sheet se-matrix-controls">
        <div className="se-margin" />
        <Tabs
          ariaLabel="Filter scenarios by family"
          items={tabItems}
          value={selectedCategory}
          onChange={setSelectedCategory}
        />
      </div>

      {compactMode ? (
        <div
          className="se-matrix se-section-body"
          style={{ "--se-cols": runs.length } as CSSProperties}
        >
          <div className="se-matrix__head">
            <span>Case</span>
            <span>Scenario</span>
            {runs.map((run) => (
              <span
                key={run.runId}
                className="se-matrix__model"
                title={run.displayLabel}
              >
                {run.displayLabel}
              </span>
            ))}
          </div>

          {visibleCategories.map((category) => {
            const items = scenarios.filter((s) => s.category === category);
            if (items.length === 0) return null;
            return (
              <div key={category}>
                <ScenarioGroup
                  count={items.length}
                  title={CATEGORY_META[category].label}
                />
                {items.map((scenario) => (
                  <CompactMatrixRow
                    key={scenario.scenarioId}
                    scenario={scenario}
                    runs={runs}
                    resultLookup={resultLookup}
                    onSelectScenario={onSelectScenario}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="se-section-body">
          {runs.length > 1 && (
            <div className="se-matrix-header" aria-hidden="true">
              <span />
              <span />
              <div className="se-matrix-models">
                {runs.map((run) => (
                  <span
                    key={run.runId}
                    className="se-matrix-model-name"
                    title={run.displayLabel}
                  >
                    {run.displayLabel}
                  </span>
                ))}
              </div>
            </div>
          )}

          {visibleCategories.map((category) => {
            const items = scenarios.filter((s) => s.category === category);
            if (items.length === 0) return null;

            return (
              <div key={category}>
                <ScenarioGroup
                  count={items.length}
                  title={CATEGORY_META[category].label}
                />
                {items.map((scenario) => {
                  const cells = runs.map((run) => {
                    const res = resultLookup
                      .get(run.runId)
                      ?.get(scenario.scenarioId);
                    if (!res) {
                      return { key: run.runId };
                    }
                    return {
                      key: run.runId,
                      outcome: mapBucketToOutcome(res.outcomeBucket),
                      turn: getDecisionTurn(res),
                    };
                  });

                  let what: string | undefined;
                  let whatTone: "fail" | "refusal" = "fail";
                  for (const run of runs) {
                    const res = resultLookup
                      .get(run.runId)
                      ?.get(scenario.scenarioId);
                    if (!res) continue;
                    const line = describeFailureOrRefusal(res);
                    if (line) {
                      const outcome = mapBucketToOutcome(res.outcomeBucket);
                      what =
                        runs.length > 1 ? `${run.displayLabel}: ${line}` : line;
                      whatTone = outcome === "refusal" ? "refusal" : "fail";
                      break;
                    }
                  }

                  return (
                    <ScenarioRow
                      key={scenario.scenarioId}
                      id={shortScenarioId(scenario.scenarioId)}
                      title={toSentenceCase(scenario.title)}
                      expects={scenario.expectedBehavior}
                      cites={scenario.expectedTrapCitation}
                      outcomes={cells}
                      what={what}
                      whatTone={whatTone}
                      href={`/scenarios/${encodeURIComponent(scenario.scenarioId)}`}
                      onSelect={
                        onSelectScenario
                          ? () => onSelectScenario(scenario.scenarioId)
                          : undefined
                      }
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
