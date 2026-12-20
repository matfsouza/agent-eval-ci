import { styleText } from "node:util";
import type { Env } from "../env.js";
import {
  formatDelta,
  formatDuration,
  formatPercent,
  formatPValue,
  formatTokens,
  formatUsd,
} from "../format.js";
import type { Report, ScenarioReport } from "../report.js";

type Style = Parameters<typeof styleText>[0];

export interface ConsoleOptions {
  color: boolean;
  /** Path of the HTML report, mentioned in the last line when present. */
  reportPath?: string;
}

/** Follows https://no-color.org and FORCE_COLOR, otherwise colors only on a terminal. */
export function shouldUseColor(env: Env, stream: { isTTY?: boolean }): boolean {
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== "") return false;
  if (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== "0") return true;
  return stream.isTTY === true;
}

function painter(color: boolean) {
  return (style: Style, text: string): string =>
    color ? styleText(style, text, { validateStream: false }) : text;
}

function symbol(scenario: ScenarioReport): [string, Style] {
  if (scenario.blocking) return ["✖", "red"];
  if (scenario.status === "new") return ["•", "cyan"];
  if (scenario.result.passes < scenario.result.runs.length) return ["!", "yellow"];
  return ["✔", "green"];
}

function detail(scenario: ScenarioReport): string {
  if (scenario.status === "critical-failure") return `(critical: ${scenario.reason})`;
  if (scenario.status === "new") return "(new, no baseline yet)";
  const { verdict } = scenario;
  if (!verdict || (verdict.delta === 0 && !scenario.blocking)) return "";
  return `(baseline ${formatPercent(verdict.baselineRate)}, Δ ${formatDelta(verdict.delta)}%, ${formatPValue(verdict.pValue)})`;
}

function summary(report: Report): string {
  const regressions = report.scenarios.filter((s) => s.status === "regressed").length;
  const critical = report.scenarios.filter((s) => s.status === "critical-failure").length;
  const parts = [
    regressions > 0 && `${regressions} regression${regressions === 1 ? "" : "s"}`,
    critical > 0 && `${critical} critical failure${critical === 1 ? "" : "s"}`,
  ].filter(Boolean);
  return parts.join(", ");
}

export function renderConsole(report: Report, options: ConsoleOptions): string {
  const paint = painter(options.color);
  const nameWidth = Math.max(0, ...report.scenarios.map((s) => s.result.name.length));
  const countWidth = Math.max(
    0,
    ...report.scenarios.map((s) => `${s.result.passes}/${s.result.runs.length}`.length),
  );
  const lines: string[] = [];
  let suite: string | undefined;

  for (const scenario of report.scenarios) {
    const { result } = scenario;
    if (result.suite !== suite) {
      suite = result.suite;
      lines.push("", ` ${paint("bold", suite)}`);
    }
    const [mark, style] = symbol(scenario);
    const count = `${result.passes}/${result.runs.length}`.padStart(countWidth);
    const rate = formatPercent(result.passes / result.runs.length).padStart(4);
    const extra = detail(scenario);
    const row = `   ${paint(style, mark)} ${result.name.padEnd(nameWidth)}  ${count}  ${rate}`;
    lines.push(extra ? `${row}  ${paint(scenario.blocking ? style : "dim", extra)}` : row);
  }

  const { totals } = report;
  lines.push(
    "",
    ` ${paint("dim", `Cost: ${formatUsd(totals.costUsd)} · Tokens: ${formatTokens(totals.inputTokens + totals.outputTokens)} · Duration: ${formatDuration(report.durationMs)}`)}`,
  );
  for (const warning of report.warnings) lines.push(` ${paint("yellow", `! ${warning}`)}`);
  if (report.budget?.exceeded) {
    lines.push(
      ` ${paint("yellow", `! Budget of ${formatUsd(report.budget.limitUsd)} reached after ${formatUsd(report.budget.spentUsd)}; some runs were skipped`)}`,
    );
  }
  const where = options.reportPath ? `. Full report: ${options.reportPath}` : "";
  lines.push(
    report.blocking
      ? ` ${paint("red", `✖ ${summary(report)}`)}${where}`
      : ` ${paint("green", "✔ No regressions")}${where}`,
  );
  return `${lines.join("\n")}\n`;
}
