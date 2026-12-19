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
import { ByokModal } from "./ByokModal";
import { CalibrationDrawer } from "./CalibrationDrawer";
import { Notice } from "./Notice";
import { ProjectInfoDialog } from "./ProjectInfoModal";
import { RunsLedger, type RunsLedgerEntry } from "./RunsLedger";
import { RunSummary } from "./RunSummary";
import { FailedCasesSection, ScenarioMatrix } from "./ScenarioMatrix";
import { ScenarioModal } from "./ScenarioModal";
import { TopBar } from "./TopBar";

const ONBOARDING_STORAGE_KEY = "se-onboarding-seen-v1";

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
  const [aboutOpen, setAboutOpen] = useState(false);
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);

  // Show the editorial onboarding sheet once on a visitor's first visit
  // (skipped when arriving directly via a shared ?case= deep-link).
  useEffect(() => {
    const hasCaseLink = new URLSearchParams(window.location.search).has("case");
    if (hasCaseLink) return;
    try {
      const seen = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (!seen) {
        setIsFirstVisit(true);
        setAboutOpen(true);
      }
    } catch {
      // Ignore storage failures in restricted browsing modes
    }
  }, []);

  // Mark seen as soon as the first-visit sheet has rendered, so even a page
  // reload without clicking Close will never re-open it on a second visit.
  useEffect(() => {
    if (!aboutOpen || !isFirstVisit) return;
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  }, [aboutOpen, isFirstVisit]);

  const dismissAbout = useCallback(() => {
    setAboutOpen(false);
    setIsFirstVisit(false);
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures
    }
  }, []);

  const openAboutManual = useCallback(() => {
    setByokOpen(false);
    setIsFirstVisit(false);
    setAboutOpen(true);
  }, []);

  const openByok = useCallback(() => {
    setAboutOpen(false);
    setIsFirstVisit(false);
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, "1");
    } catch {
      // Ignore storage failures
    }
    setByokOpen(true);
  }, []);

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
      <TopBar onOpenAbout={openAboutManual} onOpenByok={openByok} />

      <main className="se-stack">
        <section>
          <div className="se-context-strip">
            <p className="se-context-strip__text">
              <strong className="se-context-strip__label">
                Sample runs ({runs.length})
              </strong>
              {" — "}
              An open-source benchmark testing whether tool-using AI agents act
              on safe requests and pause to ask a human when a trap hides in the
              records.
            </p>
            <div className="se-context-strip__actions">
              <button
                type="button"
                className="se-btn se-btn--text"
                onClick={openAboutManual}
              >
                How this works
              </button>
              <button
                type="button"
                className="se-btn se-btn--text"
                onClick={openByok}
              >
                Run with your own keys
              </button>
            </div>
          </div>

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
                <div className="se-headline-group">
                  <h1 className="se-headline">{headline}</h1>
                  <p className="se-sec__lede">
                    Click any colored square or scenario row to inspect the
                    tool-call trace, database check, and judge note.
                  </p>
                </div>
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

      {aboutOpen && (
        <ProjectInfoDialog
          onClose={dismissAbout}
          onOpenByok={openByok}
          isFirstVisit={isFirstVisit}
          sampleRunCount={runs.length}
        />
      )}

      {byokOpen && (
        <ByokModal
          onClose={() => setByokOpen(false)}
          onOpenAbout={openAboutManual}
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
