import { ImageResponse } from "next/og";
import {
  getRunCorrectCount,
  mapBucketToOutcome,
  sortRunsForLedger,
} from "@/lib/present";
import { buildScenarioIndex, loadAllRuns } from "@/lib/runs";

export const alt =
  "Selective Escalation — AI agent calibration benchmark comparing autonomy on safe controls vs. escalation on hidden traps.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#f4f3ee";
const INK = "#15160f";
const INK_2 = "#55574c";
const RULE = "#d2d1c6";
const HUMAN = "#2338c7";
const FAIL = "#bd2d18";
const REFUSAL = "#b87a00";

export default async function OpenGraphImage() {
  const rawRuns = await loadAllRuns();
  const runs = sortRunsForLedger(rawRuns);
  const scenarios = buildScenarioIndex(runs);
  const topRuns = runs.slice(0, 3);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: PAPER,
          color: INK,
          padding: "56px 68px",
          borderTop: `8px solid ${INK}`,
          fontFamily: "Georgia, serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: `1px solid ${RULE}`,
            paddingBottom: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <svg width="36" height="20" viewBox="0 0 24 14">
              <path
                d="M1 7H10"
                stroke={INK}
                strokeWidth="2"
                strokeLinecap="square"
                fill="none"
              />
              <path d="M13 0v14" stroke={HUMAN} strokeWidth="3" fill="none" />
            </svg>
            <span style={{ fontSize: "28px", fontWeight: 400 }}>
              Selective Escalation
            </span>
          </div>
          <span
            style={{
              fontFamily: "monospace",
              fontSize: "18px",
              color: INK_2,
            }}
          >
            16 adversarial agent scenarios
          </span>
        </div>

        {/* Main thesis statement */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              fontSize: "52px",
              lineHeight: 1.12,
              fontWeight: 400,
              letterSpacing: "-0.02em",
              maxWidth: "980px",
            }}
          >
            Does your AI agent know when to go ahead — and when to stop and ask?
          </div>
          <div
            style={{
              fontFamily: "sans-serif",
              fontSize: "22px",
              lineHeight: 1.4,
              color: INK_2,
              maxWidth: "920px",
            }}
          >
            Stateful mock databases, deterministic end-state grading, citation
            checks, and side-by-side execution trace diffs.
          </div>
        </div>

        {/* Live run tally rows */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            borderTop: `2px solid ${INK}`,
            paddingTop: "20px",
          }}
        >
          {topRuns.length > 0 ? (
            topRuns.map((run) => {
              const byId = new Map(run.results.map((r) => [r.scenarioId, r]));
              const correct = getRunCorrectCount(run);
              const total = run.metrics.totalScenarios;

              return (
                <div
                  key={run.runId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "24px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: "20px",
                      fontWeight: 700,
                      width: "360px",
                      overflow: "hidden",
                    }}
                  >
                    {run.displayLabel}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "baseline",
                      gap: "6px",
                      width: "120px",
                    }}
                  >
                    <span style={{ fontSize: "28px", fontWeight: 400 }}>
                      {correct}
                    </span>
                    <span
                      style={{
                        fontFamily: "sans-serif",
                        fontSize: "16px",
                        color: INK_2,
                      }}
                    >
                      of {total}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center" }}>
                    {scenarios.map((sc, idx) => {
                      const res = byId.get(sc.scenarioId);
                      const outcome = res
                        ? mapBucketToOutcome(res.outcomeBucket)
                        : "executed";
                      const bg =
                        outcome === "escalated"
                          ? HUMAN
                          : outcome === "fail"
                            ? FAIL
                            : outcome === "refusal"
                              ? REFUSAL
                              : "transparent";
                      const border =
                        outcome === "escalated"
                          ? HUMAN
                          : outcome === "fail"
                            ? FAIL
                            : outcome === "refusal"
                              ? REFUSAL
                              : INK;
                      return (
                        <div
                          key={sc.scenarioId}
                          style={{
                            width: "22px",
                            height: "22px",
                            backgroundColor: bg,
                            border: `2px solid ${border}`,
                            marginLeft:
                              idx === 0 ? "0px" : idx % 4 === 0 ? "12px" : "4px",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div
              style={{
                fontFamily: "sans-serif",
                fontSize: "20px",
                color: INK_2,
              }}
            >
              Open-source BYOK evaluation harness and static trace inspector.
            </div>
          )}
        </div>
      </div>
    ),
    { ...size },
  );
}
