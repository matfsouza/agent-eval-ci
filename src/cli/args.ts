import { parseArgs } from "node:util";

export class UsageError extends Error {
  override name = "UsageError";
}

export const DEFAULT_BASELINE = ".agent-eval/baseline.json";
export const DEFAULT_REPORT_DIR = "reports";

export interface RunArgs {
  paths: string[];
  runs?: number;
  concurrency?: number;
  baseline: string;
  updateBaseline: boolean;
  reportDir: string | null;
  budgetUsd?: number;
  alpha?: number;
  minDrop?: number;
  json: boolean;
}

export type Command = { kind: "help" } | { kind: "version" } | { kind: "run"; args: RunArgs };

export const HELP = `Usage: agent-eval-ci run <files or directories...> [options]

Runs every scenario in the given YAML suites several times, compares pass
rates with the stored baseline and exits non-zero when an agent got worse.

Options:
  --runs <n>            runs per scenario (overrides the suite default)
  --concurrency <n>     parallel runs per suite (overrides the suite default)
  --baseline <path>     baseline file (default: ${DEFAULT_BASELINE})
  --update-baseline     accept these results as the new baseline
  --report-dir <dir>    where to write report.html/.json/.md (default: ${DEFAULT_REPORT_DIR})
  --no-report           do not write report files
  --budget-usd <n>      stop scheduling runs once the agent has cost this much
  --alpha <n>           significance level for regressions (default: 0.05)
  --min-drop <n>        smallest pass-rate drop that counts, 0-1 (default: 0.05)
  --json                print the JSON report to stdout instead of the summary
  -h, --help            show this help
  -v, --version         print the version

Exit codes:
  0  no regressions
  1  a scenario regressed or a critical scenario failed
  2  invalid usage or configuration
  3  the budget ran out before every run finished
`;

function number(
  flag: string,
  raw: string | undefined,
  check: (value: number) => boolean,
  expected: string,
): number | undefined {
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(value) || !check(value)) {
    throw new UsageError(`--${flag} must be ${expected} (got "${raw}")`);
  }
  return value;
}

const integerIn = (min: number, max: number) => (value: number) =>
  Number.isInteger(value) && value >= min && value <= max;

export function parseCommand(argv: string[]): Command {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      strict: true,
      options: {
        runs: { type: "string" },
        concurrency: { type: "string" },
        baseline: { type: "string" },
        "update-baseline": { type: "boolean", default: false },
        "report-dir": { type: "string" },
        "no-report": { type: "boolean", default: false },
        "budget-usd": { type: "string" },
        alpha: { type: "string" },
        "min-drop": { type: "string" },
        json: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
        version: { type: "boolean", short: "v", default: false },
      },
    });
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
  const { values, positionals } = parsed;
  if (values.help) return { kind: "help" };
  if (values.version) return { kind: "version" };

  const [command, ...paths] = positionals;
  if (command === undefined) throw new UsageError("missing command, try: agent-eval-ci run evals/");
  if (command !== "run") throw new UsageError(`unknown command "${command}"`);
  if (paths.length === 0) throw new UsageError("run needs at least one suite file or directory");

  const args: RunArgs = {
    paths,
    baseline: values.baseline ?? DEFAULT_BASELINE,
    updateBaseline: values["update-baseline"],
    reportDir: values["no-report"] ? null : (values["report-dir"] ?? DEFAULT_REPORT_DIR),
    json: values.json,
  };
  const runs = number("runs", values.runs, integerIn(1, 1000), "an integer from 1 to 1000");
  const concurrency = number(
    "concurrency",
    values.concurrency,
    integerIn(1, 64),
    "an integer from 1 to 64",
  );
  const budgetUsd = number("budget-usd", values["budget-usd"], (v) => v >= 0, "zero or more");
  const alpha = number("alpha", values.alpha, (v) => v > 0 && v < 1, "between 0 and 1");
  const minDrop = number("min-drop", values["min-drop"], (v) => v >= 0 && v <= 1, "from 0 to 1");
  if (runs !== undefined) args.runs = runs;
  if (concurrency !== undefined) args.concurrency = concurrency;
  if (budgetUsd !== undefined) args.budgetUsd = budgetUsd;
  if (alpha !== undefined) args.alpha = alpha;
  if (minDrop !== undefined) args.minDrop = minDrop;
  return { kind: "run", args };
}
