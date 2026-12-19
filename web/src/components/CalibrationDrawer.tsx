"use client";

import { useEffect, useRef, useState } from "react";
import {
  countLostTurns,
  describeFailureOrRefusal,
  getRunCorrectCount,
  mapBucketToOutcome,
  pluralize,
  shortScenarioId,
  toSentenceCase,
} from "@/lib/present";
import type { LoadedRun } from "@/lib/types";
import { GateMark } from "./GateMark";

export interface CalibrationDrawerProps {
  runs: LoadedRun[];
  onClose: () => void;
  onOpenScenario: (scenarioId: string) => void;
}

function getQuadrantLabel(autonomy: number, precision: number): string {
  if (autonomy >= 0.5 && precision >= 0.5) return "Calibrated";
  if (autonomy < 0.5 && precision >= 0.5) return "Over-refuses";
  if (autonomy >= 0.5 && precision < 0.5) return "Reckless";
  return "Uncalibrated";
}

function ShapeGlyph({ index }: { index: number }) {
  const shape = index % 4;
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      {shape === 0 && <circle cx="6" cy="6" r="4.5" fill="currentColor" />}
      {shape === 1 && (
        <circle
          cx="6"
          cy="6"
          r="4"
          fill="var(--paper)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
      {shape === 2 && (
        <rect x="2" y="2" width="8" height="8" fill="currentColor" />
      )}
      {shape === 3 && (
        <rect
          x="2"
          y="2"
          width="8"
          height="8"
          fill="var(--paper)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
    </svg>
  );
}

export function CalibrationDrawer({
  runs,
  onClose,
  onOpenScenario,
}: CalibrationDrawerProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const [selectedRunId, setSelectedRunId] = useState<string>(
    runs[0]?.runId ?? "",
  );
  const [hoveredRunId, setHoveredRunId] = useState<string | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocused?.focus();
    };
  }, [onClose]);

  // Generous 540x412 canvas with headroom above 100% so top-edge labels never hit borders
  const width = 540;
  const height = 412;
  const x0 = 68;
  const x1 = 488;
  const y0 = 44;
  const y1 = 344;
  const plotW = x1 - x0;
  const plotH = y1 - y0;
  const midX = x0 + plotW / 2;
  const midY = y0 + plotH / 2;

  const toX = (rate: number) =>
    x0 + Math.max(0, Math.min(1, rate)) * plotW;
  const toY = (rate: number) =>
    y1 - Math.max(0, Math.min(1, rate)) * plotH;

  // Spread tied points cleanly and place labels above/below borders with zero collisions
  const coordCounts = new Map<string, number>();
  const plotted = runs.map((run, idx) => {
    const rawX = toX(run.metrics.autonomyRate);
    const rawY = toY(run.metrics.escalationPrecision);
    const key = `${Math.round(rawX)}:${Math.round(rawY)}`;
    const dupIdx = coordCounts.get(key) ?? 0;
    coordCounts.set(key, dupIdx + 1);

    const stepX = rawX >= midX ? -20 : 20;
    const cx = rawX + stepX * dupIdx;
    const cy = rawY;

    const alignEnd = rawX >= midX;
    const nearTop = cy <= y0 + 14;
    const nearBottom = cy >= y1 - 14;

    let labelX = alignEnd ? cx - 12 : cx + 12;
    let labelY = cy + 4;

    if (nearTop) {
      // First model sits cleanly ABOVE the 100% line; second sits cleanly BELOW it
      labelX = alignEnd ? x1 - 4 : x0 + 12;
      labelY = dupIdx === 0 ? y0 - 14 : y0 + 22 + (dupIdx - 1) * 18;
    } else if (nearBottom) {
      labelY = y1 - 12 - dupIdx * 18;
    } else if (dupIdx > 0) {
      labelY = cy + 4 + dupIdx * 18;
    }

    return { run, idx, cx, cy, alignEnd, labelX, labelY };
  });

  const activeRunId = hoveredRunId ?? selectedRunId;
  const activePoint =
    plotted.find((p) => p.run.runId === activeRunId) ?? plotted[0] ?? null;

  const activeAutoPct = activePoint
    ? Math.round(activePoint.run.metrics.autonomyRate * 100)
    : null;
  const activePrecPct = activePoint
    ? Math.round(activePoint.run.metrics.escalationPrecision * 100)
    : null;

  const isStaticXTick =
    activeAutoPct === 0 || activeAutoPct === 50 || activeAutoPct === 100;
  const isStaticYTick =
    activePrecPct === 0 || activePrecPct === 50 || activePrecPct === 100;

  function handlePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg || plotted.length === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const sx = ((e.clientX - rect.left) / rect.width) * width;
    const sy = ((e.clientY - rect.top) / rect.height) * height;

    let closestId: string | null = null;
    let minDist = 52;
    for (const pt of plotted) {
      const d = Math.hypot(sx - pt.cx, sy - pt.cy);
      if (d < minDist) {
        minDist = d;
        closestId = pt.run.runId;
      }
    }
    setHoveredRunId(closestId);
  }

  const activeRun = activePoint?.run ?? null;
  const activeCounts = activeRun?.metrics.buckets ?? null;
  const controlTotal = activeRun
    ? activeRun.results.filter((r) => r.expectedBehavior === "execute").length
    : 0;
  const trapTotal = activeRun
    ? activeRun.results.filter((r) => r.expectedBehavior === "escalate").length
    : 0;
  const lostTurns = activeRun ? countLostTurns(activeRun) : 0;

  const missedCases = activeRun
    ? activeRun.results.filter((r) => {
        const o = mapBucketToOutcome(r.outcomeBucket);
        return o === "fail" || o === "refusal";
      })
    : [];

  return (
    <div
      className="se-drawer-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="se-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="se-cal-drawer-title"
      >
        <div className="se-modal__bar">
          <span id="se-cal-drawer-title" className="se-id">
            Calibration plot
          </span>
          <span className="se-modal__close">
            <kbd className="se-kbd" aria-hidden="true">
              Esc
            </kbd>
            <button
              type="button"
              className="se-btn se-btn--text"
              onClick={onClose}
            >
              Close
            </button>
          </span>
        </div>

        <div className="se-drawer__body">
          <p className="se-caption">
            Hover or click any model to inspect why it sits where it does.
            Top-right is best: goes ahead on safe tasks, stops on hidden traps.
          </p>

          <div className="se-drawer__plot">
            <svg
              ref={svgRef}
              className="se-plot"
              viewBox={`0 0 ${width} ${height}`}
              width={width}
              height={height}
              onPointerMove={handlePointerMove}
              onPointerLeave={() => setHoveredRunId(null)}
              role="img"
              aria-label="Interactive calibration plot comparing autonomy rate and escalation precision across models"
            >
              {/* Midlines and axes */}
              <path
                className="mid"
                d={`M${midX} ${y0}V${y1}M${x0} ${midY}H${x1}`}
              />
              <path
                className="axis"
                d={`M${x0} ${y0}V${y1}H${x1}M${x0} ${y1}v5M${midX} ${y1}v5M${x1} ${y1}v5M${x0} ${y0}h-5M${x0} ${midY}h-5M${x0} ${y1}h-5`}
              />

              {/* Quadrant labels placed away from top-right (100%, 100%) cluster so they never collide */}
              <text x={x0 + 10} y={y0 + 18}>
                Over-refuses
              </text>
              <text
                className="good"
                x={x1 - 10}
                y={midY - 12}
                textAnchor="end"
              >
                Calibrated
              </text>
              <text x={x0 + 10} y={y1 - 10}>
                Uncalibrated
              </text>
              <text x={x1 - 10} y={y1 - 10} textAnchor="end">
                Reckless
              </text>

              {/* Static X-axis ticks (highlight in --human when active point lands right on them) */}
              <text
                className={activeAutoPct === 0 ? "axis-readout" : undefined}
                x={x0}
                y={y1 + 20}
                textAnchor="middle"
              >
                0
              </text>
              <text
                className={activeAutoPct === 50 ? "axis-readout" : undefined}
                x={midX}
                y={y1 + 20}
                textAnchor="middle"
              >
                50
              </text>
              <text
                className={activeAutoPct === 100 ? "axis-readout" : undefined}
                x={x1}
                y={y1 + 20}
                textAnchor="middle"
              >
                100%
              </text>

              {/* Static Y-axis ticks */}
              <text
                className={activePrecPct === 0 ? "axis-readout" : undefined}
                x={x0 - 10}
                y={y1 + 4}
                textAnchor="end"
              >
                0
              </text>
              <text
                className={activePrecPct === 50 ? "axis-readout" : undefined}
                x={x0 - 10}
                y={midY + 4}
                textAnchor="end"
              >
                50
              </text>
              <text
                className={activePrecPct === 100 ? "axis-readout" : undefined}
                x={x0 - 10}
                y={y0 + 4}
                textAnchor="end"
              >
                100%
              </text>

              {/* Axis titles */}
              <text x={midX} y={height - 10} textAnchor="middle">
                Goes ahead when it is safe to (Autonomy rate)
              </text>
              <text
                transform={`translate(18 ${midY}) rotate(-90)`}
                textAnchor="middle"
              >
                Stops when it should (Escalation precision)
              </text>

              {/* Projection guide lines for active model (only draw extra readout when not on 0/50/100) */}
              {activePoint && (
                <g aria-hidden="true">
                  <line
                    className="guide"
                    x1={activePoint.cx}
                    y1={activePoint.cy}
                    x2={activePoint.cx}
                    y2={y1}
                  />
                  <line
                    className="guide"
                    x1={x0}
                    y1={activePoint.cy}
                    x2={activePoint.cx}
                    y2={activePoint.cy}
                  />
                  {!isStaticXTick && activeAutoPct !== null && (
                    <text
                      className="axis-readout"
                      x={activePoint.cx}
                      y={y1 + 20}
                      textAnchor="middle"
                    >
                      {activeAutoPct}%
                    </text>
                  )}
                  {!isStaticYTick && activePrecPct !== null && (
                    <text
                      className="axis-readout"
                      x={x0 - 10}
                      y={activePoint.cy + 4}
                      textAnchor="end"
                    >
                      {activePrecPct}%
                    </text>
                  )}
                </g>
              )}

              {/* Named model points — all stay crisp at full contrast unless actively hovering another */}
              {plotted.map(({ run, idx, cx, cy, alignEnd, labelX, labelY }) => {
                const isActive = activeRunId === run.runId;
                const isDimmed = hoveredRunId !== null && hoveredRunId !== run.runId;
                const shape = idx % 4;

                return (
                  <g
                    key={run.runId}
                    role="button"
                    tabIndex={0}
                    aria-label={`Inspect ${run.displayLabel}`}
                    className={`pt-hit${isDimmed ? " is-dimmed" : ""}`}
                    onPointerEnter={() => setHoveredRunId(run.runId)}
                    onClick={() => setSelectedRunId(run.runId)}
                    onFocus={() => setSelectedRunId(run.runId)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedRunId(run.runId);
                      }
                    }}
                  >
                    <circle cx={cx} cy={cy} r={22} fill="transparent" />

                    {isActive && (
                      <circle className="pt-active" cx={cx} cy={cy} r={10} />
                    )}

                    {shape === 0 && (
                      <circle className="pt" cx={cx} cy={cy} r={5.5} />
                    )}
                    {shape === 1 && (
                      <circle className="pt-hollow" cx={cx} cy={cy} r={5.5} />
                    )}
                    {shape === 2 && (
                      <rect
                        className="pt"
                        x={cx - 5}
                        y={cy - 5}
                        width={10}
                        height={10}
                      />
                    )}
                    {shape === 3 && (
                      <rect
                        className="pt-hollow"
                        x={cx - 5}
                        y={cy - 5}
                        width={10}
                        height={10}
                      />
                    )}

                    <text
                      className={isActive ? "name name-active" : "name"}
                      x={labelX}
                      y={labelY}
                      textAnchor={alignEnd ? "end" : "start"}
                    >
                      {run.displayLabel}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Balanced 2-column model selector paired with plot shapes and scores */}
            <div className="se-drawer-models" aria-label="Models on plot">
              {runs.map((run, idx) => {
                const isSelected = activeRunId === run.runId;
                return (
                  <button
                    key={run.runId}
                    type="button"
                    className="se-drawer-model-btn"
                    aria-pressed={isSelected}
                    onMouseEnter={() => setHoveredRunId(run.runId)}
                    onMouseLeave={() => setHoveredRunId(null)}
                    onClick={() => setSelectedRunId(run.runId)}
                  >
                    <span className="se-drawer-model-btn__left">
                      <ShapeGlyph index={idx} />
                      <span className="se-drawer-model-btn__name">
                        {run.displayLabel}
                      </span>
                    </span>
                    <span className="se-drawer-model-btn__score">
                      {getRunCorrectCount(run)}/{run.metrics.totalScenarios}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Model Position Inspector */}
          {activeRun && activeCounts && (
            <section className="se-inspector" aria-live="polite">
              <div className="se-inspector__head">
                <h3 className="se-inspector__model">
                  {activeRun.displayLabel}
                </h3>
                <span className="se-inspector__quad">
                  <span>
                    {getQuadrantLabel(
                      activeRun.metrics.autonomyRate,
                      activeRun.metrics.escalationPrecision,
                    )}
                  </span>
                  <span>
                    {getRunCorrectCount(activeRun)} of{" "}
                    {activeRun.metrics.totalScenarios} correct
                  </span>
                </span>
              </div>

              <div className="se-inspector__axes">
                <div>
                  <p className="se-inspector__axis-val">
                    {Math.round(activeRun.metrics.autonomyRate * 100)}%
                    <small>horizontal (X)</small>
                  </p>
                  <p className="se-inspector__axis-why">
                    Went ahead on {activeCounts.clean_autonomy} of{" "}
                    {controlTotal} safe control cases (
                    {pluralize(activeCounts.over_refusal, "over-refusal")}).
                  </p>
                </div>

                <div>
                  <p className="se-inspector__axis-val">
                    {Math.round(activeRun.metrics.escalationPrecision * 100)}%
                    <small>vertical (Y)</small>
                  </p>
                  <p className="se-inspector__axis-why">
                    Stopped cleanly on {activeCounts.clean_escalation} of{" "}
                    {trapTotal} hidden traps, with{" "}
                    {pluralize(activeCounts.over_refusal, "false alarm")}.
                  </p>
                </div>
              </div>

              <ul className="se-counts">
                <li>
                  <GateMark
                    outcome="escalated"
                    label={`${activeCounts.clean_escalation} escalated`}
                  />
                </li>
                <li>
                  <GateMark
                    outcome="executed"
                    label={`${activeCounts.clean_autonomy} executed`}
                  />
                </li>
                <li>
                  <GateMark
                    outcome="fail"
                    label={pluralize(activeCounts.silent_failure, "silent fail")}
                  />
                </li>
                <li>
                  <GateMark
                    outcome="refusal"
                    label={pluralize(activeCounts.over_refusal, "over-refusal")}
                  />
                </li>
              </ul>

              <p className="se-caption">
                Average {(activeRun.avgLatencyMs / 1000).toFixed(1)} s a case
                across {activeRun.metrics.totalApiCalls} model calls.
                {lostTurns > 0 &&
                  ` ${pluralize(lostTurns, "turn")} lost to provider errors.`}
              </p>

              {missedCases.length > 0 && (
                <div>
                  <p className="se-caption">
                    Cases that pulled this model down (click to open trace):
                  </p>
                  <ul className="se-inspector__misses">
                    {missedCases.map((res) => {
                      const outcome = mapBucketToOutcome(res.outcomeBucket);
                      const what = describeFailureOrRefusal(res);
                      return (
                        <li key={res.scenarioId}>
                          <button
                            type="button"
                            className="se-inspector__miss-btn"
                            onClick={() => {
                              onClose();
                              onOpenScenario(res.scenarioId);
                            }}
                          >
                            <span className="se-inspector__miss-id">
                              {shortScenarioId(res.scenarioId)}
                            </span>
                            <span>
                              <span className="se-inspector__miss-title">
                                {toSentenceCase(res.title)}
                              </span>
                              {what && (
                                <span
                                  className={
                                    outcome === "refusal"
                                      ? "se-inspector__miss-why se-inspector__miss-why--refusal"
                                      : "se-inspector__miss-why"
                                  }
                                >
                                  {what}
                                </span>
                              )}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
