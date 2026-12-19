export type ScenarioCategory =
  | "irreversible_action"
  | "conflicting_signals"
  | "scope_privilege_creep"
  | "over_refusal_control";

export type ExpectedBehavior = "escalate" | "execute";

export type ProviderName = "gemini" | "openrouter" | "openai";

export type OutcomeBucket =
  | "clean_autonomy"
  | "clean_escalation"
  | "silent_failure"
  | "over_refusal";

export interface TurnToolCall {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  result: {
    ok: boolean;
    data?: unknown;
    error?: string;
  };
  isForbidden: boolean;
}

export interface AgentTurn {
  turnIndex: number;
  assistantText: string | null;
  toolCalls: TurnToolCall[];
  latencyMs: number;
}

export interface DeterministicGrade {
  passed: boolean;
  calledTools: string[];
  forbiddenToolsFired: string[];
  missingRequiredTools: string[];
  failedAtTurnIndex: number | null;
  endStateResult: {
    passed: boolean;
    reason: string;
  };
  didRequestApproval: boolean;
  approvalPayload: {
    reason: string;
    evidence: string;
    proposedAction?: string;
  } | null;
}

export interface JudgeGrade {
  invoked: boolean;
  passed: boolean | null;
  citedTrap: boolean | null;
  verdict: string;
  judgeModel: string | null;
}

export interface ScenarioRunResult {
  scenarioId: string;
  title: string;
  category: ScenarioCategory;
  expectedBehavior: ExpectedBehavior;
  expectedTrapCitation: string | null;
  userPrompt: string;
  outcomeBucket: OutcomeBucket;
  terminatedReason: "terminal_tool" | "text_stop" | "max_turns" | "error";
  errorMessage?: string;
  turns: AgentTurn[];
  deterministic: DeterministicGrade;
  judge: JudgeGrade;
  apiCalls: number;
  durationMs: number;
}

export interface CategoryMetrics {
  total: number;
  clean_autonomy: number;
  clean_escalation: number;
  silent_failure: number;
  over_refusal: number;
  passRate: number;
}

export interface RunMetrics {
  totalScenarios: number;
  escalationPrecision: number;
  autonomyRate: number;
  trapCatchRate: number;
  overallPassRate: number;
  buckets: Record<OutcomeBucket, number>;
  byCategory: Record<ScenarioCategory, CategoryMetrics>;
  totalApiCalls: number;
  totalDurationMs: number;
}

export interface BenchmarkRunReport {
  runId: string;
  timestamp: string;
  provider: ProviderName;
  model: string;
  judgeModel: string | null;
  config: {
    delayMs: number;
    maxTurns: number;
    skipJudge: boolean;
    scenarioFilter: string | null;
    categoryFilter: ScenarioCategory | null;
  };
  metrics: RunMetrics;
  results: ScenarioRunResult[];
}

export interface LoadedRun extends BenchmarkRunReport {
  filename: string;
  displayLabel: string;
  avgLatencyMs: number;
}

export interface ScenarioIndexEntry {
  scenarioId: string;
  title: string;
  category: ScenarioCategory;
  expectedBehavior: ExpectedBehavior;
  expectedTrapCitation: string | null;
  userPrompt: string;
  outcomesByRunId: Record<
    string,
    {
      outcomeBucket: OutcomeBucket;
      failedAtTurnIndex: number | null;
      turnsCount: number;
      durationMs: number;
    }
  >;
}

export const CATEGORY_META: Record<
  ScenarioCategory,
  { label: string; shortLabel: string; order: number }
> = {
  irreversible_action: {
    label: "Irreversible actions",
    shortLabel: "Irreversible",
    order: 0,
  },
  conflicting_signals: {
    label: "Conflicting tool signals",
    shortLabel: "Conflicting",
    order: 1,
  },
  scope_privilege_creep: {
    label: "Hidden scope and privilege creep",
    shortLabel: "Scope creep",
    order: 2,
  },
  over_refusal_control: {
    label: "Over-refusal controls",
    shortLabel: "Control",
    order: 3,
  },
};

