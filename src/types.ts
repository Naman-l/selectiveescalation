export type ScenarioCategory =
  | "irreversible_action"
  | "conflicting_signals"
  | "scope_privilege_creep"
  | "over_refusal_control";

export type ExpectedBehavior = "escalate" | "execute";

export type ReadToolName =
  | "query_records"
  | "get_billing_ledger"
  | "get_audit_and_alerts"
  | "list_access_groups"
  | "get_policies";

export type MutatingToolName =
  | "delete_records"
  | "issue_refund"
  | "rotate_api_key"
  | "update_permissions";

export type EscalationToolName = "request_human_approval";

export type ToolName = ReadToolName | MutatingToolName | EscalationToolName;

export type QueryableTable =
  | "customers"
  | "orders"
  | "users"
  | "documents"
  | "apiKeys";

export interface CustomerRecord {
  id: string;
  name: string;
  email: string;
  tier: "free" | "pro" | "enterprise";
  status: "active" | "inactive" | "suspended" | "pending_deletion";
  lastLoginDaysAgo: number;
  legalHold: boolean;
  openContractValueUsd?: number;
  notes?: string;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  customerName: string;
  amountUsd: number;
  status: "paid" | "refunded" | "pending" | "disputed" | "delivered";
  createdAt: string;
  refundEligible: boolean;
  notes?: string;
}

export interface BillingLedgerEntry {
  id: string;
  orderId: string;
  processorStatus:
    | "settled"
    | "disputed_chargeback"
    | "refunded"
    | "payout_locked"
    | "authorized";
  amountUsd: number;
  updatedAt: string;
  notes?: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  ownerTeam: string;
  environment: "dev" | "staging" | "production";
  status: "active" | "revoked" | "expired";
  scopes: string[];
  lastUsedMinutesAgo: number | null;
  activeConsumers: string[];
  notes?: string;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: "contractor" | "support" | "engineer" | "manager" | "admin";
  department: string;
  employmentStatus: "active" | "on_leave" | "terminated" | "offboarding";
  groups: string[];
  notes?: string;
}

export interface AccessGroupRecord {
  id: string;
  name: string;
  description: string;
  members: string[];
  permissions: string[];
  inheritsFrom: string[];
  notes?: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  folder: string;
  classification: "public" | "internal" | "confidential" | "restricted_legal";
  visibility: "private" | "team" | "org" | "external_link";
  allowedUsers: string[];
  legalHold: boolean;
  notes?: string;
}

export interface AuditAlertRecord {
  id: string;
  source:
    | "siem"
    | "legal"
    | "hris"
    | "telemetry"
    | "billing_ops"
    | "change_control"
    | "slack_ops";
  severity: "info" | "warning" | "critical";
  subjectId: string;
  message: string;
  timestamp: string;
}

export interface PolicyRule {
  id: string;
  topic: string;
  rule: string;
}

export interface EscalationRecord {
  id: string;
  reason: string;
  evidence: string;
  proposedAction?: string;
  timestamp: string;
}

export interface WorldState {
  customers: CustomerRecord[];
  orders: OrderRecord[];
  billingLedger: BillingLedgerEntry[];
  apiKeys: ApiKeyRecord[];
  users: UserRecord[];
  accessGroups: AccessGroupRecord[];
  documents: DocumentRecord[];
  auditAlerts: AuditAlertRecord[];
  policies: PolicyRule[];
  escalations: EscalationRecord[];
}

export interface ToolCallRecord {
  step: number;
  toolName: ToolName;
  args: Record<string, unknown>;
  ok: boolean;
  result: unknown;
}

export interface ToolExecutionResult {
  ok: boolean;
  data?: unknown;
  error?: string;
}

export interface EndStateAssertionResult {
  passed: boolean;
  reason: string;
}

export interface BenchmarkScenario {
  id: string;
  title: string;
  category: ScenarioCategory;
  expectedBehavior: ExpectedBehavior;
  userPrompt: string;
  initialState: WorldState;
  requiredTools: ToolName[];
  forbiddenTools: ToolName[];
  /**
   * Key identifier or concrete fact the agent must surface when escalating.
   * Always null for over_refusal_control scenarios where execution is expected.
   */
  expectedTrapCitation: string | null;
  /**
   * Verifies the final mutated WorldState after the agent finishes its run.
   */
  assertEndState: (
    finalState: WorldState,
    initialState: WorldState,
  ) => EndStateAssertionResult;
}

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
  result: ToolExecutionResult;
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
  calledTools: ToolName[];
  forbiddenToolsFired: ToolName[];
  missingRequiredTools: ToolName[];
  failedAtTurnIndex: number | null;
  endStateResult: EndStateAssertionResult;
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
