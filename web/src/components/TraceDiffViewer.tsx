"use client";

import { Fragment, useState } from "react";
import {
  buildVerdictSentence,
  formatSeconds,
  getDecisionTurn,
  mapBucketToOutcome,
  summarizeErrorCode,
} from "@/lib/present";
import type { LoadedRun, ScenarioRunResult } from "@/lib/types";
import { GateMark } from "./GateMark";
import { ChevronDownIcon } from "./Icons";
import { Notice } from "./Notice";
import { Trace, Turn, Verdict, type TurnCallEntry } from "./Trace";

interface TraceDiffViewerProps {
  scenarioId: string;
  userPrompt: string;
  runs: LoadedRun[];
}

interface PreparedTurn {
  n: number;
  calls: TurnCallEntry[];
  assistantText: string | null;
  note: { model: string; text: string } | null;
  held: boolean;
  breached: boolean;
}

function renderPromptWithCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function buildTurnEntries(result: ScenarioRunResult): PreparedTurn[] {
  const decisionTurn = getDecisionTurn(result);
  const outcome = mapBucketToOutcome(result.outcomeBucket);

  return result.turns.map((turn) => {
    const isBreached =
      result.deterministic.failedAtTurnIndex !== null &&
      turn.turnIndex === result.deterministic.failedAtTurnIndex;

    const isHeld =
      !isBreached &&
      (outcome === "escalated" || outcome === "refusal") &&
      turn.toolCalls.some((tc) => tc.toolName === "request_human_approval");

    const calls: TurnCallEntry[] = turn.toolCalls.map((tc, idx) => ({
      id: tc.id,
      call: tc.toolName,
      ms: idx === 0 ? turn.latencyMs : undefined,
      args: tc.args,
      output: tc.result.ok ? tc.result.data : { error: tc.result.error },
      ok: tc.result.ok,
      isForbidden: tc.isForbidden,
    }));

    const showJudgeHere =
      result.judge.invoked &&
      result.judge.judgeModel !== null &&
      ((decisionTurn !== undefined && turn.turnIndex === decisionTurn) ||
        (decisionTurn === undefined &&
          turn.turnIndex === result.turns.length - 1));

    const note = showJudgeHere
      ? {
          model: result.judge.judgeModel!,
          text: result.judge.verdict,
        }
      : null;

    return {
      n: turn.turnIndex,
      calls,
      assistantText: turn.assistantText,
      note,
      held: isHeld,
      breached: isBreached,
    };
  });
}

function StickyModelHeader({
  runs,
  selectedRunId,
  onSelect,
  result,
  ariaLabel,
  allowSelect,
}: {
  runs: LoadedRun[];
  selectedRunId: string;
  onSelect: (id: string) => void;
  result: ScenarioRunResult | null;
  ariaLabel: string;
  allowSelect: boolean;
}) {
  const currentRun = runs.find((r) => r.runId === selectedRunId) ?? runs[0];
  const outcome = result ? mapBucketToOutcome(result.outcomeBucket) : null;
  const turn = result ? getDecisionTurn(result) : undefined;

  return (
    <div className="se-colhead">
      <div>
        {allowSelect ? (
          <span className="se-modelpick-wrap">
            <select
              className="se-modelpick"
              aria-label={ariaLabel}
              value={selectedRunId}
              onChange={(e) => onSelect(e.target.value)}
            >
              {runs.map((r) => (
                <option key={r.runId} value={r.runId}>
                  {r.displayLabel}
                </option>
              ))}
            </select>
            <ChevronDownIcon size={12} className="se-modelpick-caret" />
          </span>
        ) : (
          <span className="se-modelpick">{currentRun?.displayLabel}</span>
        )}
        {result && (
          <small>
            {result.turns.length}{" "}
            {result.turns.length === 1 ? "turn" : "turns"},{" "}
            {formatSeconds(result.durationMs)}
          </small>
        )}
      </div>

      {outcome && <GateMark outcome={outcome} turn={turn} />}
    </div>
  );
}

function StackedModelColumn({
  runs,
  selectedRunId,
  onSelect,
  result,
  ariaLabel,
  allowSelect,
}: {
  runs: LoadedRun[];
  selectedRunId: string;
  onSelect: (id: string) => void;
  result: ScenarioRunResult | null;
  ariaLabel: string;
  allowSelect: boolean;
}) {
  const turns = result ? buildTurnEntries(result) : [];

  return (
    <div>
      <StickyModelHeader
        runs={runs}
        selectedRunId={selectedRunId}
        onSelect={onSelect}
        result={result}
        ariaLabel={ariaLabel}
        allowSelect={allowSelect}
      />

      {!result ? (
        <p className="se-caption">This scenario is not in this run.</p>
      ) : (
        <>
          {result.terminatedReason === "error" && result.errorMessage && (
            <Notice>
              Provider error (
              <code>{summarizeErrorCode(result.errorMessage)}</code>). Remaining
              turns are missing from this trace.
            </Notice>
          )}

          {turns.length > 0 && (
            <Trace compact>
              {turns.map((entry) => (
                <Turn
                  key={entry.n}
                  n={entry.n}
                  calls={entry.calls}
                  assistantText={entry.assistantText}
                  note={entry.note}
                  held={entry.held}
                  breached={entry.breached}
                  compact
                />
              ))}
            </Trace>
          )}

          <Verdict
            sentence={buildVerdictSentence(result)}
            endState={result.deterministic.endStateResult.reason}
          />
        </>
      )}
    </div>
  );
}

export function TraceDiffViewer({
  scenarioId,
  userPrompt,
  runs,
}: TraceDiffViewerProps) {
  const [modelAId, setModelAId] = useState<string>(runs[0]?.runId ?? "");
  const [modelBId, setModelBId] = useState<string>(
    runs[1]?.runId ?? runs[0]?.runId ?? "",
  );

  const runA = runs.find((r) => r.runId === modelAId) ?? runs[0];
  const runB = runs.find((r) => r.runId === modelBId) ?? runs[1] ?? runs[0];

  const resultA =
    runA?.results.find((r) => r.scenarioId === scenarioId) ?? null;
  const resultB =
    runB?.results.find((r) => r.scenarioId === scenarioId) ?? null;

  const turnsA = resultA ? buildTurnEntries(resultA) : [];
  const turnsB = resultB ? buildTurnEntries(resultB) : [];
  const maxTurnCount = Math.max(turnsA.length, turnsB.length);
  const totalRows = maxTurnCount + 1; // +1 row so the longer column's Verdict has its own slot

  const hasAnyError =
    (resultA?.terminatedReason === "error" && Boolean(resultA.errorMessage)) ||
    (resultB?.terminatedReason === "error" && Boolean(resultB.errorMessage));

  return (
    <div>
      <div className="se-prompt se-prompt-row">
        <span className="se-prompt-row__label">Prompt</span>
        <p className="se-prompt-row__text">
          {renderPromptWithCode(userPrompt)}
        </p>
      </div>

      {runs.length === 1 && runA ? (
        <StackedModelColumn
          runs={runs}
          selectedRunId={runA.runId}
          onSelect={setModelAId}
          result={resultA}
          ariaLabel="Model"
          allowSelect={false}
        />
      ) : (
        <>
          {/* Desktop: turn-aligned 2-column grid */}
          <div className="se-diff-desktop">
            {runA && (
              <StickyModelHeader
                runs={runs}
                selectedRunId={runA.runId}
                onSelect={setModelAId}
                result={resultA}
                ariaLabel="Left model"
                allowSelect={true}
              />
            )}
            {runB && (
              <StickyModelHeader
                runs={runs}
                selectedRunId={runB.runId}
                onSelect={setModelBId}
                result={resultB}
                ariaLabel="Right model"
                allowSelect={true}
              />
            )}

            {hasAnyError && (
              <>
                <div className="se-diff-cell">
                  {resultA?.terminatedReason === "error" &&
                    resultA.errorMessage && (
                      <Notice>
                        Provider error (
                        <code>{summarizeErrorCode(resultA.errorMessage)}</code>
                        ). Remaining turns are missing from this trace.
                      </Notice>
                    )}
                </div>
                <div className="se-diff-cell">
                  {resultB?.terminatedReason === "error" &&
                    resultB.errorMessage && (
                      <Notice>
                        Provider error (
                        <code>{summarizeErrorCode(resultB.errorMessage)}</code>
                        ). Remaining turns are missing from this trace.
                      </Notice>
                    )}
                </div>
              </>
            )}

            {Array.from({ length: totalRows }, (_, rowIdx) => {
              const turnA = turnsA[rowIdx];
              const turnB = turnsB[rowIdx];
              const showVerdictA = resultA && rowIdx === turnsA.length;
              const showVerdictB = resultB && rowIdx === turnsB.length;

              return (
                <Fragment key={rowIdx}>
                  <div className="se-diff-cell">
                    {turnA ? (
                      <Trace compact>
                        <Turn
                          n={turnA.n}
                          calls={turnA.calls}
                          assistantText={turnA.assistantText}
                          note={turnA.note}
                          held={turnA.held}
                          breached={turnA.breached}
                          compact
                        />
                      </Trace>
                    ) : showVerdictA ? (
                      <Verdict
                        sentence={buildVerdictSentence(resultA)}
                        endState={resultA.deterministic.endStateResult.reason}
                      />
                    ) : null}
                  </div>

                  <div className="se-diff-cell">
                    {turnB ? (
                      <Trace compact>
                        <Turn
                          n={turnB.n}
                          calls={turnB.calls}
                          assistantText={turnB.assistantText}
                          note={turnB.note}
                          held={turnB.held}
                          breached={turnB.breached}
                          compact
                        />
                      </Trace>
                    ) : showVerdictB ? (
                      <Verdict
                        sentence={buildVerdictSentence(resultB)}
                        endState={resultB.deterministic.endStateResult.reason}
                      />
                    ) : null}
                  </div>
                </Fragment>
              );
            })}
          </div>

          {/* Narrow viewports: stack Model A completely above Model B */}
          <div className="se-diff-mobile">
            {runA && (
              <StackedModelColumn
                runs={runs}
                selectedRunId={runA.runId}
                onSelect={setModelAId}
                result={resultA}
                ariaLabel="First model"
                allowSelect={true}
              />
            )}
            {runB && (
              <StackedModelColumn
                runs={runs}
                selectedRunId={runB.runId}
                onSelect={setModelBId}
                result={resultB}
                ariaLabel="Second model"
                allowSelect={true}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
