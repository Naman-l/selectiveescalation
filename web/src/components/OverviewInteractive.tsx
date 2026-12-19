"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { FAMILY_SLUG, parseFamilyParam } from "@/lib/present";
import type {
  LoadedRun,
  ScenarioCategory,
  ScenarioIndexEntry,
} from "@/lib/types";
import { Button } from "./Button";
import { CalibrationDrawer } from "./CalibrationDrawer";
import { Notice } from "./Notice";
import { RunsLedger, type RunsLedgerEntry } from "./RunsLedger";
import { RunSummary } from "./RunSummary";
import { FailedCasesSection, ScenarioMatrix } from "./ScenarioMatrix";
import { ScenarioModal } from "./ScenarioModal";

interface OverviewInteractiveProps {
  runs: LoadedRun[];
  scenarios: ScenarioIndexEntry[];
  headline: string;
  ledgerEntries: RunsLedgerEntry[];
  errorSummary: { affectedRunCount: number; sampleCode: string } | null;
  hasFailedSection: boolean;
}

function runCountWord(n: number): string {
  if (n === 1) return "One run";
  if (n === 2) return "Two runs";
  if (n === 3) return "Three runs";
  return `${n} runs`;
}

export function OverviewInteractive({
  runs,
  scenarios,
  headline,
  ledgerEntries,
  errorSummary,
  hasFailedSection,
}: OverviewInteractiveProps) {
  const searchParams = useSearchParams();

  const [selectedFamily, setSelectedFamily] = useState<
    ScenarioCategory | "all"
  >(() => parseFamilyParam(searchParams.get("family")));

  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(() => {
    const fromUrl = searchParams.get("case");
    if (fromUrl && scenarios.some((s) => s.scenarioId === fromUrl)) {
      return fromUrl;
    }
    return null;
  });

  const [plotOpen, setPlotOpen] = useState(false);

  // Sync browser Back / Forward with modal and family filter state
  useEffect(() => {
    function handlePopState() {
      const params = new URLSearchParams(window.location.search);
      const caseParam = params.get("case");
      setActiveScenarioId(
        caseParam && scenarios.some((s) => s.scenarioId === caseParam)
          ? caseParam
          : null,
      );
      setSelectedFamily(parseFamilyParam(params.get("family")));
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [scenarios]);

  const updateUrl = useCallback(
    (
      nextCase: string | null,
      nextFamily: ScenarioCategory | "all",
      push: boolean,
    ) => {
      const url = new URL(window.location.href);
      if (nextCase) {
        url.searchParams.set("case", nextCase);
      } else {
        url.searchParams.delete("case");
      }
      if (nextFamily === "all") {
        url.searchParams.delete("family");
      } else {
        url.searchParams.set("family", FAMILY_SLUG[nextFamily]);
      }
      const target = `${url.pathname}${url.search}${url.hash}`;
      if (push) {
        window.history.pushState(null, "", target);
      } else {
        window.history.replaceState(null, "", target);
      }
    },
    [],
  );

  const openScenario = useCallback(
    (scenarioId: string) => {
      const isAlreadyOpen = activeScenarioId !== null;
      setActiveScenarioId(scenarioId);
      updateUrl(scenarioId, selectedFamily, !isAlreadyOpen);
    },
    [activeScenarioId, selectedFamily, updateUrl],
  );

  const closeScenario = useCallback(() => {
    setActiveScenarioId(null);
    updateUrl(null, selectedFamily, false);
  }, [selectedFamily, updateUrl]);

  const handleFamilyChange = useCallback(
    (next: ScenarioCategory | "all") => {
      setSelectedFamily(next);
      updateUrl(activeScenarioId, next, false);
    },
    [activeScenarioId, updateUrl],
  );

  const activeScenario = activeScenarioId
    ? (scenarios.find((s) => s.scenarioId === activeScenarioId) ?? null)
    : null;

  return (
    <>
      <main className="se-stack">
        <section>
          {runs.length === 1 && ledgerEntries[0] ? (
            <>
              <div className="se-headline-row">
                <span />
                <Button variant="quiet" onClick={() => setPlotOpen(true)}>
                  Calibration plot
                </Button>
              </div>
              <RunSummary
                marginLabel="Run 1"
                model={ledgerEntries[0].model}
                outcomes={ledgerEntries[0].outcomes}
                meanSeconds={ledgerEntries[0].meanSeconds}
                onSelectScenario={openScenario}
              />
            </>
          ) : (
            <>
              <div className="se-headline-row">
                <h1 className="se-headline">{headline}</h1>
                <Button variant="quiet" onClick={() => setPlotOpen(true)}>
                  Calibration plot
                </Button>
              </div>
              <RunsLedger
                entries={ledgerEntries}
                onSelectScenario={openScenario}
              />
            </>
          )}

          {errorSummary && (
            <div className="se-over-notice">
              <Notice>
                {runCountWord(errorSummary.affectedRunCount)} hit provider
                errors (<code>{errorSummary.sampleCode}</code>). Those turns are
                missing from{" "}
                {errorSummary.affectedRunCount === 1
                  ? "its trace"
                  : "their traces"}
                ; open a scenario to see where.
              </Notice>
            </div>
          )}
        </section>

        {hasFailedSection && (
          <FailedCasesSection
            runs={runs}
            scenarios={scenarios}
            onSelectScenario={openScenario}
          />
        )}

        <ScenarioMatrix
          runs={runs}
          scenarios={scenarios}
          sectionNumber={hasFailedSection ? "Table 2" : "Table 1"}
          selectedCategory={selectedFamily}
          onCategoryChange={handleFamilyChange}
          onSelectScenario={openScenario}
        />
      </main>

      {plotOpen && (
        <CalibrationDrawer
          runs={runs}
          onClose={() => setPlotOpen(false)}
          onOpenScenario={openScenario}
        />
      )}

      {activeScenario && (
        <ScenarioModal
          scenario={activeScenario}
          scenarios={scenarios}
          runs={runs}
          onClose={closeScenario}
          onNavigate={openScenario}
          onSelectFamily={handleFamilyChange}
        />
      )}
    </>
  );
}
