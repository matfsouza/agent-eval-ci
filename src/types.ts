export interface ToolCall {
  name: string;
  args?: Record<string, unknown>;
}

export interface Usage {
  inputTokens?: number;
  outputTokens?: number;
  costUsd?: number;
}

export interface Trace {
  output: unknown;
  toolCalls: ToolCall[];
  usage: Usage;
  latencyMs: number;
  error?: string;
}

/** What an adapter returns. The runner fills in latency and defaults. */
export interface AgentResponse {
  output: unknown;
  toolCalls?: ToolCall[];
  usage?: Usage;
}

export interface Target {
  readonly description: string;
  invoke(input: unknown, signal: AbortSignal): Promise<AgentResponse>;
}

export interface JudgeVerdict {
  pass: boolean;
  reason: string;
}

export interface Judge {
  readonly description: string;
  grade(request: { rubric: string; input: unknown; trace: Trace }): Promise<JudgeVerdict>;
}

export interface CheckOutcome {
  label: string;
  passed: boolean;
  detail?: string;
}

export interface RunResult {
  index: number;
  passed: boolean;
  trace: Trace;
  checks: CheckOutcome[];
}

export interface ScenarioResult {
  key: string;
  suite: string;
  name: string;
  critical: boolean;
  runs: RunResult[];
  passes: number;
  costUsd: number;
  meanLatencyMs: number;
}
