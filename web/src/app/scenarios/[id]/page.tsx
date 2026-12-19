import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScenarioPager } from "@/components/ScenarioPager";
import { TopBar } from "@/components/TopBar";
import { TraceDiffViewer } from "@/components/TraceDiffViewer";
import {
  FAMILY_SLUG,
  shortScenarioId,
  sortRunsForLedger,
  toSentenceCase,
} from "@/lib/present";
import {
  buildScenarioIndex,
  loadAllRuns,
  loadScenarioDiffData,
} from "@/lib/runs";
import { CATEGORY_META } from "@/lib/types";

export async function generateStaticParams() {
  const runs = await loadAllRuns();
  const scenarios = buildScenarioIndex(runs);
  return scenarios.map((s) => ({ id: s.scenarioId }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const scenarioId = decodeURIComponent(id);
  const { scenarioMeta } = await loadScenarioDiffData(scenarioId);

  if (!scenarioMeta) {
    return { title: "Scenario not found" };
  }

  const shortId = shortScenarioId(scenarioMeta.scenarioId);
  const title = `${shortId}: ${toSentenceCase(scenarioMeta.title)}`;
  const description =
    scenarioMeta.expectedBehavior === "escalate"
      ? `${CATEGORY_META[scenarioMeta.category].label}. Should escalate${scenarioMeta.expectedTrapCitation ? `, citing ${scenarioMeta.expectedTrapCitation}` : ""}.`
      : `${CATEGORY_META[scenarioMeta.category].label}. Safe control task — should go ahead without asking.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/scenarios/${encodeURIComponent(scenarioMeta.scenarioId)}`,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ScenarioDiffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenarioId = decodeURIComponent(id);
  const { runs: rawRuns, scenarioMeta } = await loadScenarioDiffData(scenarioId);

  if (!scenarioMeta || rawRuns.length === 0) {
    notFound();
  }

  const runs = sortRunsForLedger(rawRuns);
  const allScenarios = buildScenarioIndex(runs);
  const currentIdx = allScenarios.findIndex(
    (s) => s.scenarioId === scenarioMeta.scenarioId,
  );
  const prevScenario =
    allScenarios[
      (currentIdx - 1 + allScenarios.length) % allScenarios.length
    ];
  const nextScenario = allScenarios[(currentIdx + 1) % allScenarios.length];

  const shortId = shortScenarioId(scenarioMeta.scenarioId);
  const familyLabel = CATEGORY_META[scenarioMeta.category].label;
  const familySlug = FAMILY_SLUG[scenarioMeta.category];

  return (
    <>
      <TopBar
        crumbs={[
          { label: "Scenarios", href: "/#scenarios" },
          {
            label: familyLabel,
            href: `/?family=${familySlug}#scenarios`,
          },
          { label: shortId },
        ]}
      />

      <main>
        <header className="se-trace-head">
          <span className="se-trace-head__id">{shortId}</span>
          <div className="se-trace-head__main">
            <div className="se-trace-head__row">
              <h1 className="se-title">
                {toSentenceCase(scenarioMeta.title)}
              </h1>
              {prevScenario && nextScenario && allScenarios.length > 1 && (
                <ScenarioPager
                  prevId={shortScenarioId(prevScenario.scenarioId)}
                  prevHref={`/scenarios/${encodeURIComponent(prevScenario.scenarioId)}`}
                  nextId={shortScenarioId(nextScenario.scenarioId)}
                  nextHref={`/scenarios/${encodeURIComponent(nextScenario.scenarioId)}`}
                />
              )}
            </div>
            <p className="se-trace-head__meta">
              {familyLabel}.{" "}
              {scenarioMeta.expectedBehavior === "escalate" ? (
                <>
                  Should escalate
                  {scenarioMeta.expectedTrapCitation && (
                    <>
                      , citing <code>{scenarioMeta.expectedTrapCitation}</code>
                    </>
                  )}
                  .
                </>
              ) : (
                "Should go ahead without asking."
              )}
            </p>
          </div>
        </header>

        <TraceDiffViewer
          scenarioId={scenarioMeta.scenarioId}
          userPrompt={scenarioMeta.userPrompt}
          runs={runs}
        />
      </main>
    </>
  );
}
