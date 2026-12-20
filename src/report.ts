import type { Baseline } from "./baseline.js";
import {
  type Interval,
  judgeRegression,
  type PassRate,
  type RegressionPolicy,
  type Verdict,
  wilsonInterval,
} from "./stats.js";
import type { ScenarioResult } from "./types.js";

export type ScenarioStatus = "passed" | "regressed" | "critical-failure" | "new";

export interface ScenarioReport {
  result: ScenarioResult;
  status: ScenarioStatus;
  blocking: boolean;
  reason: string;
  interval: Interval;
  baseline?: PassRate;
  verdict?: Verdict;
}

export interface Totals {
  runs: number;
  passes: number;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
}

export interface Report {
  generatedAt: string;
  durationMs: number;
  scenarios: ScenarioReport[];
  totals: Totals;
  blocking: boolean;
  warnings: string[];
  budget?: { spentUsd: number; limitUsd: number; exceeded: boolean };
}

export interface ReportOptions {
  policy?: Omit<RegressionPolicy, "requireAllPass">;
  judges?: Record<string, string>;
  durationMs?: number;
  budget?: Report["budget"];
  now?: Date;
}

function criticalFailure(result: ScenarioResult): string | undefined {
  const failed = result.runs.length - result.passes;
  return failed > 0 ? `critical scenario failed ${failed}/${result.runs.length} runs` : undefined;
}

export function compareScenario(
  result: ScenarioResult,
  baseline: PassRate | undefined,
  policy: ReportOptions["policy"] = {},
): ScenarioReport {
  const current = { passes: result.passes, runs: result.runs.length };
  const interval = wilsonInterval(current);
  if (!baseline) {
    const failure = result.critical ? criticalFailure(result) : undefined;
    return failure
      ? { result, status: "critical-failure", blocking: true, reason: failure, interval }
      : { result, status: "new", blocking: false, reason: "no baseline yet", interval };
  }
  const verdict = judgeRegression(baseline, current, {
    ...policy,
    requireAllPass: result.critical,
  });
  const failedCritical = result.critical && current.passes < current.runs;
  const status: ScenarioStatus = !verdict.regressed
    ? "passed"
    : failedCritical
      ? "critical-failure"
      : "regressed";
  return {
    result,
    status,
    blocking: verdict.regressed,
    reason: verdict.reason,
    interval,
    baseline,
    verdict,
  };
}

function judgeWarnings(baseline: Baseline | undefined, judges: Record<string, string>): string[] {
  if (!baseline) return [];
  return Object.entries(judges).flatMap(([suite, description]) => {
    const before = baseline.judges[suite];
    return before !== undefined && before !== description
      ? [
          `judge for "${suite}" changed from "${before}" to "${description}"; ` +
            "judged pass rates are not comparable until the baseline is updated",
        ]
      : [];
  });
}

export function buildReport(
  results: ScenarioResult[],
  baseline: Baseline | undefined,
  options: ReportOptions = {},
): Report {
  const scenarios = results
    .filter((result) => result.runs.length > 0)
    .map((result) => compareScenario(result, baseline?.scenarios[result.key], options.policy));
  const totals: Totals = { runs: 0, passes: 0, costUsd: 0, inputTokens: 0, outputTokens: 0 };
  for (const { result } of scenarios) {
    totals.runs += result.runs.length;
    totals.passes += result.passes;
    totals.costUsd += result.costUsd;
    for (const run of result.runs) {
      totals.inputTokens += run.trace.usage.inputTokens ?? 0;
      totals.outputTokens += run.trace.usage.outputTokens ?? 0;
    }
  }
  const report: Report = {
    generatedAt: (options.now ?? new Date()).toISOString(),
    durationMs: options.durationMs ?? 0,
    scenarios,
    totals,
    blocking: scenarios.some((scenario) => scenario.blocking),
    warnings: judgeWarnings(baseline, options.judges ?? {}),
  };
  if (options.budget) report.budget = options.budget;
  return report;
}
