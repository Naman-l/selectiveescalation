"use client";

import { useEffect, useRef } from "react";
import { shortScenarioId, toSentenceCase } from "@/lib/present";
import {
  CATEGORY_META,
  type LoadedRun,
  type ScenarioCategory,
  type ScenarioIndexEntry,
} from "@/lib/types";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import { TraceDiffViewer } from "./TraceDiffViewer";

export interface ScenarioModalProps {
  scenario: ScenarioIndexEntry;
  scenarios: ScenarioIndexEntry[];
  runs: LoadedRun[];
  onClose: () => void;
  onNavigate: (scenarioId: string) => void;
  onSelectFamily: (category: ScenarioCategory | "all") => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

export function ScenarioModal({
  scenario,
  scenarios,
  runs,
  onClose,
  onNavigate,
  onSelectFamily,
}: ScenarioModalProps) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const currentIdx = scenarios.findIndex(
    (s) => s.scenarioId === scenario.scenarioId,
  );
  const prevScenario =
    scenarios[(currentIdx - 1 + scenarios.length) % scenarios.length];
  const nextScenario = scenarios[(currentIdx + 1) % scenarios.length];

  const shortId = shortScenarioId(scenario.scenarioId);
  const familyLabel = CATEGORY_META[scenario.category].label;

  // Lock background page scroll and move focus into modal on open
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocused?.focus();
    };
  }, []);

  // Reset modal scroll position when stepping between scenarios
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [scenario.scenarioId]);

  // Keyboard shortcuts: Escape closes, [ and ] step through scenarios
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      if (e.key === "[" && prevScenario) {
        e.preventDefault();
        onNavigate(prevScenario.scenarioId);
      } else if (e.key === "]" && nextScenario) {
        e.preventDefault();
        onNavigate(nextScenario.scenarioId);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, onNavigate, prevScenario, nextScenario]);

  return (
    <div
      className="se-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="se-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="se-modal-title"
      >
        <div className="se-modal__bar">
          <nav aria-label="Breadcrumb">
            <ol className="se-crumbs">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectFamily("all");
                    onClose();
                  }}
                >
                  Scenarios
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectFamily(scenario.category);
                    onClose();
                  }}
                >
                  {familyLabel}
                </button>
              </li>
              <li aria-current="page">{shortId}</li>
            </ol>
          </nav>

          <div className="se-modal__actions">
            {prevScenario && nextScenario && scenarios.length > 1 && (
              <nav className="se-pager" aria-label="Cases">
                <a
                  href={`/scenarios/${encodeURIComponent(prevScenario.scenarioId)}`}
                  className="se-pager__link"
                  title={`Previous case (${shortScenarioId(prevScenario.scenarioId)}), shortcut [`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
                      return;
                    e.preventDefault();
                    onNavigate(prevScenario.scenarioId);
                  }}
                >
                  <ChevronLeftIcon size={13} />
                  <span>{shortScenarioId(prevScenario.scenarioId)}</span>
                </a>
                <a
                  href={`/scenarios/${encodeURIComponent(nextScenario.scenarioId)}`}
                  className="se-pager__link"
                  title={`Next case (${shortScenarioId(nextScenario.scenarioId)}), shortcut ]`}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
                      return;
                    e.preventDefault();
                    onNavigate(nextScenario.scenarioId);
                  }}
                >
                  <span>{shortScenarioId(nextScenario.scenarioId)}</span>
                  <ChevronRightIcon size={13} />
                </a>
              </nav>
            )}

            <span className="se-modal__close">
              <kbd className="se-kbd" aria-hidden="true">
                Esc
              </kbd>
              <button
                type="button"
                className="se-btn se-btn--text"
                onClick={onClose}
                aria-label="Close scenario details"
              >
                Close
              </button>
            </span>
          </div>
        </div>

        <div ref={bodyRef} className="se-modal__body">
          <header className="se-trace-head">
            <span className="se-trace-head__id">{shortId}</span>
            <div className="se-trace-head__main">
              <h2 id="se-modal-title" className="se-title">
                {toSentenceCase(scenario.title)}
              </h2>
              <p className="se-trace-head__meta">
                {familyLabel}.{" "}
                {scenario.expectedBehavior === "escalate" ? (
                  <>
                    Should escalate
                    {scenario.expectedTrapCitation && (
                      <>
                        , citing <code>{scenario.expectedTrapCitation}</code>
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
            scenarioId={scenario.scenarioId}
            userPrompt={scenario.userPrompt}
            runs={runs}
          />
        </div>
      </div>
    </div>
  );
}
