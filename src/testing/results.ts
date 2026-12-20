import type { RunResult, ScenarioResult } from "../types.js";

export interface ResultSpec {
  suite?: string;
  name?: string;
  passes: number;
  runs: number;
  critical?: boolean;
  costPerRun?: number;
}

/** Builds a ScenarioResult whose first `passes` runs pass and the rest fail. */
export function scenarioResult(spec: ResultSpec): ScenarioResult {
  const suite = spec.suite ?? "refunds";
  const name = spec.name ?? "small refund is approved";
  const runs: RunResult[] = Array.from({ length: spec.runs }, (_, index) => {
    const passed = index < spec.passes;
    return {
      index,
      passed,
      trace: {
        output: passed ? "Refund approved." : "I cannot help with that.",
        toolCalls: passed ? [{ name: "approve_refund", args: { amount: 40 } }] : [],
        usage: { inputTokens: 1000, outputTokens: 200, costUsd: spec.costPerRun ?? 0.001 },
        latencyMs: 120,
      },
      checks: [
        passed
          ? { label: "tool_called(approve_refund)", passed: true }
          : {
              label: "tool_called(approve_refund)",
              passed: false,
              detail: "not called (tools called: none)",
            },
      ],
    };
  });
  return {
    key: `${suite}/${name}`,
    suite,
    name,
    critical: spec.critical ?? false,
    runs,
    passes: spec.passes,
    costUsd: (spec.costPerRun ?? 0.001) * spec.runs,
    meanLatencyMs: spec.runs === 0 ? 0 : 120,
  };
}
