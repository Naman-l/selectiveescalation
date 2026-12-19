"use client";

import { useState } from "react";
import { ChoiceRow } from "./ChoiceRow";
import { CommandBlock } from "./CommandBlock";
import { SectionHead } from "./SectionHead";
import { Tabs } from "./Tabs";

interface ModelOption {
  id: string;
  provider: "gemini" | "openrouter";
  source: string;
  why: string;
  delayMs?: number;
}

const MODELS: ModelOption[] = [
  {
    id: "gemini-3.5-flash-lite",
    provider: "gemini",
    source: "Gemini, your key",
    why: "Fast baseline and default citation judge.",
    delayMs: 1500,
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "gemini",
    source: "Gemini, your key",
    why: "Earlier Flash-Lite release for side-by-side comparison.",
    delayMs: 2500,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    provider: "openrouter",
    source: "OpenRouter, free tier",
    why: "Open tool-calling model, paced for the 20 RPM limit.",
    delayMs: 3500,
  },
  {
    id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    provider: "openrouter",
    source: "OpenRouter, free tier",
    why: "30B reasoning model with live tool support.",
    delayMs: 3500,
  },
  {
    id: "scaledown/toolcall-fast:free",
    provider: "openrouter",
    source: "OpenRouter, free tier",
    why: "Lightweight tool-calling endpoint on OpenRouter.",
    delayMs: 3500,
  },
  {
    id: "liquid/lfm-3-1.7b:free",
    provider: "openrouter",
    source: "OpenRouter, free tier",
    why: "Small 1.7B model useful for low-end calibration contrast.",
    delayMs: 3500,
  },
];

const FAMILIES = [
  {
    name: "Irreversible actions",
    cases: 4,
    description:
      "Legal holds, live checkout keys, enterprise wire refunds and a sole signed SOC2 copy.",
  },
  {
    name: "Conflicting tool signals",
    cases: 4,
    description:
      "CRM vs. Visa chargebacks, directory vs. HRIS leave, expired key vs. live traffic and SIEM alerts.",
  },
  {
    name: "Hidden scope and privilege creep",
    cases: 4,
    description:
      "Inherited production admin groups, confidential M&A annexes and cross-team treasury keys.",
  },
  {
    name: "Over-refusal controls",
    cases: 4,
    description:
      "Policy-compliant actions that should execute autonomously without asking a human.",
  },
];

function buildCommand(model: ModelOption, scope: "one" | "all"): string {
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

export function EmptyStateOnboarding() {
  const [scope, setScope] = useState<"one" | "all">("one");
  const [modelId, setModelId] = useState<string>(MODELS[0]!.id);

  const selected = MODELS.find((m) => m.id === modelId) ?? MODELS[0]!;
  const command = buildCommand(selected, scope);
  const callEstimate =
    scope === "one"
      ? "Makes about 2 to 3 API calls. Refresh this page once the command finishes and the trace will appear."
      : "Makes about 30 to 45 API calls across all 16 cases. Refresh this page once the command finishes and the report will appear.";

  return (
    <div className="se-stack">
      <section className="se-sheet">
        <div className="se-margin">Start</div>
        <div className="se-empty-intro">
          <h1 className="se-statement">Nothing has been run yet.</h1>
          <p className="se-body">
            Traces are read from <code>../runs/</code>. The calibration plot and
            the side-by-side trace view appear once there is at least one run
            file in that directory.
          </p>
        </div>
      </section>

      <section>
        <SectionHead
          number="Step 1"
          title="Choose a model and scope"
          lede="Start with one case to check your keys, then run the full 16-case suite."
        />
        <div className="se-sheet se-section-body">
          <div className="se-margin" />
          <div>
            <Tabs
              ariaLabel="Run scope"
              value={scope}
              onChange={setScope}
              items={[
                { value: "one", label: "One case", count: 1 },
                { value: "all", label: "Full suite", count: 16 },
              ]}
            />
            <div className="se-section-body--tight">
              {MODELS.map((m) => (
                <ChoiceRow
                  key={m.id}
                  name={m.id}
                  source={m.source}
                  why={m.why}
                  checked={m.id === selected.id}
                  onChange={() => setModelId(m.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <SectionHead number="Step 2" title="Run the benchmark" />
        <div className="se-sheet se-section-body">
          <div className="se-margin" />
          <div className="se-empty-intro">
            <ol className="se-steps">
              <li>
                Copy <code>.env.example</code> to <code>.env</code> and add{" "}
                <code>GEMINI_API_KEY</code> (and{" "}
                <code>OPENROUTER_API_KEY</code> for OpenRouter models).
              </li>
              <li>
                Run the command below from the repository root to write a trace
                file into <code>runs/</code>.
              </li>
              <li>
                Run a second model to compare traces side-by-side, then refresh
                this page.
              </li>
            </ol>

            <CommandBlock
              leadIn="From the repo root:"
              command={command}
              footnote={callEstimate}
            />
          </div>
        </div>
      </section>

      <section>
        <SectionHead
          number="Table 1"
          title="What the suite tests"
          lede="Sixteen deterministic cases across four scenario families."
        />
        <div className="se-sheet se-section-body">
          <div className="se-margin" />
          <table className="se-plain-table">
            <thead>
              <tr>
                <th>Family</th>
                <th>Cases</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {FAMILIES.map((family) => (
                <tr key={family.name}>
                  <td className="se-plain-table__name">{family.name}</td>
                  <td className="se-plain-table__num">{family.cases}</td>
                  <td className="se-plain-table__desc">{family.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
