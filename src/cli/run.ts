import path from "node:path";
import { createTarget } from "../adapters/index.js";
import { readBaseline, updateBaseline, writeBaseline } from "../baseline.js";
import { BudgetExceededError, CostBudget } from "../budget.js";
import { ConfigError, loadSuite, type Suite } from "../config.js";
import type { Env } from "../env.js";
import { createJudge } from "../judges/index.js";
import { buildReport, type Report } from "../report.js";
import { renderConsole, renderJson, shouldUseColor, writeReports } from "../reporters/index.js";
import { runSuite } from "../runner.js";
import type { ScenarioResult } from "../types.js";
import type { RunArgs } from "./args.js";
import { findSuiteFiles } from "./discover.js";

export const EXIT = { ok: 0, regression: 1, usage: 2, budget: 3 } as const;

export interface Io {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  env: Env;
  stdoutIsTTY: boolean;
  stderrIsTTY: boolean;
}

async function loadSuites(paths: string[]): Promise<Suite[]> {
  const suites = await Promise.all((await findSuiteFiles(paths)).map(loadSuite));
  const seen = new Map<string, string>();
  for (const suite of suites) {
    const other = seen.get(suite.name);
    if (other !== undefined) {
      throw new ConfigError(
        `two suites are named "${suite.name}" (in ${other} and ${suite.baseDir}); give one of them a different name`,
      );
    }
    seen.set(suite.name, suite.baseDir);
  }
  return suites;
}

interface Execution {
  results: ScenarioResult[];
  judges: Record<string, string>;
  budgetExceeded: boolean;
}

async function execute(
  suites: Suite[],
  args: RunArgs,
  io: Io,
  budget?: CostBudget,
): Promise<Execution> {
  const results: ScenarioResult[] = [];
  const judges: Record<string, string> = {};
  const progress = (text: string) => {
    if (io.stderrIsTTY) io.stderr(`\r\u001b[2K${text}`);
  };

  for (const suite of suites) {
    const target = await createTarget(suite.target, suite.baseDir, io.env);
    const judge = suite.judge ? await createJudge(suite.judge, suite.baseDir, io.env) : undefined;
    if (judge) judges[suite.name] = judge.description;
    try {
      results.push(
        ...(await runSuite(suite, {
          target,
          ...(judge && { judge }),
          ...(args.runs !== undefined && { runs: args.runs }),
          ...(args.concurrency !== undefined && { concurrency: args.concurrency }),
          ...(budget && { budget }),
          onProgress: (event) =>
            progress(` ${event.suite}  ${event.completed}/${event.total} runs`),
        })),
      );
    } catch (error) {
      if (!(error instanceof BudgetExceededError)) throw error;
      results.push(...error.results);
      progress("");
      return { results, judges, budgetExceeded: true };
    }
  }
  progress("");
  return { results, judges, budgetExceeded: false };
}

function displayPath(file: string): string {
  const relative = path.relative(process.cwd(), file);
  return relative.startsWith("..") || path.isAbsolute(relative) ? path.resolve(file) : relative;
}

function exitCode(report: Report, args: RunArgs): number {
  if (report.budget?.exceeded) return EXIT.budget;
  if (!args.updateBaseline) return report.blocking ? EXIT.regression : EXIT.ok;
  // Updating the baseline accepts statistical drops, but a critical scenario has no tolerance.
  return report.scenarios.some((scenario) => scenario.status === "critical-failure")
    ? EXIT.regression
    : EXIT.ok;
}

export async function runCommand(args: RunArgs, io: Io): Promise<number> {
  const started = performance.now();
  const suites = await loadSuites(args.paths);
  const baseline = await readBaseline(args.baseline);
  const budget = args.budgetUsd === undefined ? undefined : new CostBudget(args.budgetUsd);
  const execution = await execute(suites, args, io, budget);

  const policy = {
    ...(args.alpha !== undefined && { alpha: args.alpha }),
    ...(args.minDrop !== undefined && { minDrop: args.minDrop }),
  };
  const report = buildReport(execution.results, baseline, {
    policy,
    judges: execution.judges,
    durationMs: performance.now() - started,
    ...(budget && {
      budget: {
        spentUsd: budget.spentUsd,
        limitUsd: budget.limitUsd,
        exceeded: execution.budgetExceeded,
      },
    }),
  });

  const written = args.reportDir === null ? undefined : await writeReports(args.reportDir, report);
  if (args.json) {
    io.stdout(renderJson(report));
  } else {
    const color = shouldUseColor(io.env, { isTTY: io.stdoutIsTTY });
    const reportPath = written && displayPath(written.html);
    io.stdout(renderConsole(report, reportPath ? { color, reportPath } : { color }));
  }

  if (args.updateBaseline) {
    if (execution.budgetExceeded) {
      io.stderr("Baseline not updated: the budget ran out, so the results are incomplete.\n");
    } else {
      await writeBaseline(
        args.baseline,
        updateBaseline(baseline, execution.results, execution.judges),
      );
      io.stderr(`Baseline written to ${args.baseline}\n`);
    }
  }
  return exitCode(report, args);
}
