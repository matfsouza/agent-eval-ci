import { BudgetExceededError, CostBudget } from "./budget.js";
import { runChecks } from "./checks.js";
import type { Scenario, Suite } from "./config.js";
import type { AgentResponse, Judge, RunResult, ScenarioResult, Target, Trace } from "./types.js";

export interface ProgressEvent {
  suite: string;
  scenario: string;
  run: number;
  passed: boolean;
  completed: number;
  total: number;
}

export interface RunOptions {
  target: Target;
  judge?: Judge;
  /** Overrides the suite's default run count. A scenario's own `runs` still wins. */
  runs?: number;
  concurrency?: number;
  /** Shared across suites when the caller passes the same instance. */
  budget?: CostBudget;
  budgetUsd?: number;
  onProgress?: (event: ProgressEvent) => void;
}

export class RunTimeoutError extends Error {
  override name = "RunTimeoutError";
}

interface Job {
  scenario: number;
  run: number;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function invokeWithTimeout(
  target: Target,
  input: unknown,
  timeoutMs: number,
): Promise<AgentResponse> {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  // Racing matters: an agent that ignores the signal must not hang the whole suite.
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new RunTimeoutError(`timed out after ${timeoutMs} ms`);
      controller.abort(error);
      reject(error);
    }, timeoutMs);
  });
  try {
    return await Promise.race([target.invoke(input, controller.signal), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

async function executeRun(
  scenario: Scenario,
  index: number,
  suite: Suite,
  options: RunOptions,
): Promise<RunResult> {
  const started = performance.now();
  let trace: Trace;
  try {
    const response = await invokeWithTimeout(options.target, scenario.input, suite.timeout_ms);
    trace = {
      output: response.output,
      toolCalls: response.toolCalls ?? [],
      usage: response.usage ?? {},
      latencyMs: performance.now() - started,
    };
  } catch (error) {
    trace = {
      output: null,
      toolCalls: [],
      usage: {},
      latencyMs: performance.now() - started,
      error: message(error),
    };
  }
  const checks = await runChecks(scenario.expect, scenario.input, trace, options.judge);
  return { index, passed: checks.every((check) => check.passed), trace, checks };
}

async function pool<T>(
  jobs: T[],
  size: number,
  shouldStop: () => boolean,
  work: (job: T) => Promise<void>,
): Promise<number> {
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < jobs.length && !shouldStop()) {
      const job = jobs[next++] as T;
      await work(job);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, worker));
  return jobs.length - next;
}

function summarize(suite: Suite, scenario: Scenario, runs: RunResult[]): ScenarioResult {
  const ordered = [...runs].sort((a, b) => a.index - b.index);
  const costUsd = ordered.reduce((sum, run) => sum + (run.trace.usage.costUsd ?? 0), 0);
  const latency = ordered.reduce((sum, run) => sum + run.trace.latencyMs, 0);
  return {
    key: `${suite.name}/${scenario.name}`,
    suite: suite.name,
    name: scenario.name,
    critical: scenario.critical,
    runs: ordered,
    passes: ordered.filter((run) => run.passed).length,
    costUsd,
    meanLatencyMs: ordered.length === 0 ? 0 : latency / ordered.length,
  };
}

/**
 * Runs every scenario of a suite the configured number of times. Agent errors
 * and timeouts become failed runs; only an exhausted budget throws, and the
 * error carries whatever finished before the money ran out.
 */
export async function runSuite(suite: Suite, options: RunOptions): Promise<ScenarioResult[]> {
  const budget =
    options.budget ??
    (options.budgetUsd === undefined ? undefined : new CostBudget(options.budgetUsd));
  const jobs: Job[] = suite.scenarios.flatMap((scenario, index) => {
    const count = scenario.runs ?? options.runs ?? suite.runs;
    return Array.from({ length: count }, (_, run) => ({ scenario: index, run }));
  });
  const collected: RunResult[][] = suite.scenarios.map(() => []);
  let completed = 0;

  const skipped = await pool(
    jobs,
    options.concurrency ?? suite.concurrency,
    () => budget?.exhausted ?? false,
    async (job) => {
      const scenario = suite.scenarios[job.scenario] as Scenario;
      const result = await executeRun(scenario, job.run, suite, options);
      budget?.add(result.trace.usage.costUsd ?? 0);
      (collected[job.scenario] as RunResult[]).push(result);
      completed++;
      options.onProgress?.({
        suite: suite.name,
        scenario: scenario.name,
        run: job.run,
        passed: result.passed,
        completed,
        total: jobs.length,
      });
    },
  );

  const results = suite.scenarios.map((scenario, index) =>
    summarize(suite, scenario, collected[index] as RunResult[]),
  );
  if (skipped > 0 && budget) {
    throw new BudgetExceededError(
      budget.spentUsd,
      budget.limitUsd,
      results.filter((result) => result.runs.length > 0),
    );
  }
  return results;
}
