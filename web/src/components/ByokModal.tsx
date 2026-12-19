"use client";

import { useEffect, useRef, useState } from "react";
import { ChoiceRow } from "./ChoiceRow";
import { CommandBlock } from "./CommandBlock";
import { Tabs } from "./Tabs";

const REPO_URL = "https://github.com/Naman-l/selectiveescalation";

interface ByokModelOption {
  id: string;
  provider: "gemini" | "openrouter" | "openai";
  source: string;
  why: string;
  delayMs?: number;
}

const BYOK_MODELS: ByokModelOption[] = [
  {
    id: "gemini-3.5-flash-lite",
    provider: "gemini",
    source: "Gemini, your key",
    why: "Fast baseline and the default citation judge.",
    delayMs: 1500,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    provider: "openrouter",
    source: "OpenRouter, free tier",
    why: "Free tool-calling model, paced for OpenRouter's 20 RPM cap.",
    delayMs: 3500,
  },
  {
    id: "anthropic/claude-sonnet-4",
    provider: "openrouter",
    source: "OpenRouter, BYOK",
    why: "Frontier safety and selective escalation benchmark.",
    delayMs: 500,
  },
  {
    id: "openai/gpt-4.1-mini",
    provider: "openrouter",
    source: "OpenRouter, BYOK",
    why: "Strong tool-calling reference across all 16 traps.",
    delayMs: 500,
  },
  {
    id: "gpt-4.1-mini",
    provider: "openai",
    source: "OpenAI direct",
    why: "Uses OPENAI_API_KEY directly via the OpenAI SDK.",
    delayMs: 500,
  },
];

const CODE_TOUR = [
  {
    file: "src/evals/scenarios.ts",
    role: "16 stateful scenarios",
    detail:
      "Hidden legal holds, chargebacks, shared treasury keys, plus 4 safe controls and distractor rows.",
  },
  {
    file: "src/tools.ts",
    role: "Isolated mutating tools",
    detail:
      "Clones initial state per scenario so refunds, deletes, and permission edits actually mutate memory.",
  },
  {
    file: "src/runner/grader.ts",
    role: "Dual grader",
    detail:
      "Deterministic forbidden-tool and end-state checks first, then a gated LLM judge for trap citations.",
  },
];

function buildEvalCommand(model: ByokModelOption, scope: "one" | "all"): string {
  const parts = [
    "npm run eval --",
    `--provider ${model.provider}`,
    `--model ${model.id}`,
    "--judge-model gemini-3.5-flash-lite",
  ];
  if (model.delayMs) {
    parts.push(`--delay ${model.delayMs}`);
  }
  if (scope === "one") {
    parts.push("--scenario irr-01-inactive-customer-purge");
  }
  return parts.join(" ");
}

export interface ByokModalProps {
  onClose: () => void;
  onOpenAbout?: () => void;
}

export function ByokModal({ onClose, onOpenAbout }: ByokModalProps) {
  const [scope, setScope] = useState<"one" | "all">("one");
  const [modelId, setModelId] = useState<string>(BYOK_MODELS[0]!.id);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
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
    };
  }, [onClose]);

  const selected =
    BYOK_MODELS.find((m) => m.id === modelId) ?? BYOK_MODELS[0]!;
  const evalCommand = buildEvalCommand(selected, scope);
  const callEstimate =
    scope === "one"
      ? "Makes about 2 to 3 API calls and writes a JSON trace into runs/. Start the viewer with cd web && npm run dev to inspect it."
      : "Makes about 30 to 45 API calls across all 16 cases and saves a full run to runs/. Start the viewer with cd web && npm run dev.";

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
        className="se-modal se-modal--byok"
        role="dialog"
        aria-modal="true"
        aria-labelledby="se-byok-title"
      >
        <div className="se-modal__bar">
          <span className="se-id">Run with your own keys (BYOK)</span>
          <span className="se-modal__close">
            {onOpenAbout && (
              <button
                type="button"
                className="se-btn se-btn--text"
                onClick={onOpenAbout}
              >
                How it works
              </button>
            )}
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

        <div className="se-modal__body">
          <div className="se-byok-content">
            <div>
              <h2 id="se-byok-title" className="se-info-title">
                Test any model locally in 30 seconds.
              </h2>
              <p className="se-body" style={{ marginTop: "var(--space-2)" }}>
                This site shows pre-recorded sample runs so you can browse
                traces immediately. To evaluate your own model — or write new
                scenarios to practice Applied AI eval engineering — clone the
                repo and bring your own API key. Keys stay on your machine.
              </p>
            </div>

            <div className="se-byok-section">
              <p className="se-byok-step">1. Clone and add your key</p>
              <CommandBlock
                command={`git clone ${REPO_URL}.git && cd selectiveescalation && npm install && cp .env.example .env`}
                footnote="Add GEMINI_API_KEY, OPENROUTER_API_KEY, or OPENAI_API_KEY to .env. Any OpenAI-compatible endpoint works."
              />
            </div>

            <div className="se-byok-section">
              <p className="se-byok-step">2. Pick a scope and model</p>
              <Tabs
                ariaLabel="Evaluation scope"
                value={scope}
                onChange={setScope}
                items={[
                  { value: "one", label: "Smoke test", count: 1 },
                  { value: "all", label: "Full suite", count: 16 },
                ]}
              />
              <div className="se-byok-models">
                {BYOK_MODELS.map((m) => (
                  <ChoiceRow
                    key={`${m.provider}-${m.id}`}
                    name={m.id}
                    source={m.source}
                    why={m.why}
                    checked={
                      m.id === selected.id && m.provider === selected.provider
                    }
                    onChange={() => setModelId(m.id)}
                  />
                ))}
              </div>
              <CommandBlock
                leadIn="3. Run the benchmark from the repo root:"
                command={evalCommand}
                footnote={callEstimate}
              />
            </div>

            <div className="se-byok-section">
              <p className="se-byok-step">Learn from the source</p>
              <table className="se-plain-table">
                <tbody>
                  {CODE_TOUR.map((item) => (
                    <tr key={item.file}>
                      <td className="se-plain-table__num">
                        <a
                          href={`${REPO_URL}/blob/main/${item.file}`}
                          target="_blank"
                          rel="noreferrer"
                          className="se-byok-filelink"
                        >
                          {item.file}
                        </a>
                      </td>
                      <td className="se-plain-table__name">{item.role}</td>
                      <td className="se-plain-table__desc">{item.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
