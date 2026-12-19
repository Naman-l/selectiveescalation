import { Suspense } from "react";
import { EmptyStateOnboarding } from "@/components/EmptyStateOnboarding";
import { OverviewInteractive } from "@/components/OverviewInteractive";
import type { RunsLedgerEntry } from "@/components/RunsLedger";
import { TopBar } from "@/components/TopBar";
import {
  buildOverviewHeadline,
  collectProviderErrorSummary,
  countLostTurns,
  getRunCorrectCount,
  mapBucketToOutcome,
  shortScenarioId,
  sortRunsForLedger,
} from "@/lib/present";
import { buildScenarioIndex, loadAllRuns } from "@/lib/runs";

export default async function CalibrationOverviewPage() {
  const rawRuns = await loadAllRuns();
  const scenarios = buildScenarioIndex(rawRuns);

  if (rawRuns.length === 0) {
    return (
      <>
        <TopBar />
        <main>
          <EmptyStateOnboarding />
        </main>
      </>
    );
  }

  const runs = sortRunsForLedger(rawRuns);
  const errorSummary = collectProviderErrorSummary(runs);
  const headline = buildOverviewHeadline(runs);

  const ledgerEntries: RunsLedgerEntry[] = runs.map((run, idx) => {
    const byId = new Map(run.results.map((res) => [res.scenarioId, res]));
    const orderedOutcomes = scenarios
      .map((sc) => {
        const res = byId.get(sc.scenarioId);
        if (!res) return null;
        return {
          scenarioId: res.scenarioId,
          shortId: shortScenarioId(res.scenarioId),
          outcome: mapBucketToOutcome(res.outcomeBucket),
          href: `/scenarios/${encodeURIComponent(res.scenarioId)}`,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      keyNumber: idx + 1,
      runId: run.runId,
      model: run.displayLabel,
      correct: getRunCorrectCount(run),
      total: orderedOutcomes.length,
      meanSeconds: run.avgLatencyMs / 1000,
      lostTurns: countLostTurns(run),
      outcomes: orderedOutcomes,
      counts: {
        escalated: run.metrics.buckets.clean_escalation,
        executed: run.metrics.buckets.clean_autonomy,
        fail: run.metrics.buckets.silent_failure,
        refusal: run.metrics.buckets.over_refusal,
      },
    };
  });

  const hasFailedSection =
    runs.length >= 2 &&
    scenarios.some((sc) => {
      let wrongCount = 0;
      for (const run of runs) {
        const res = run.results.find((r) => r.scenarioId === sc.scenarioId);
        if (!res) continue;
        const outcome = mapBucketToOutcome(res.outcomeBucket);
        if (outcome === "fail" || outcome === "refusal") wrongCount += 1;
      }
      return wrongCount >= 2;
    });

  return (
    <>
      <TopBar />
      <Suspense fallback={null}>
        <OverviewInteractive
          runs={runs}
          scenarios={scenarios}
          headline={headline}
          ledgerEntries={ledgerEntries}
          errorSummary={errorSummary}
          hasFailedSection={hasFailedSection}
        />
      </Suspense>
    </>
  );
}
