import {
  formatDelta,
  formatDuration,
  formatPercent,
  formatPValue,
  formatTokens,
  formatUsd,
} from "../format.js";
import type { Report, ScenarioReport } from "../report.js";
import { escapeMarkdown } from "./escape.js";

/** Lets the GitHub Action find and update its own comment instead of adding a new one. */
export const COMMENT_MARKER = "<!-- agent-eval-ci -->";

const MAX_FAILURE_NOTES = 20;

function mark(scenario: ScenarioReport): string {
  if (scenario.blocking) return "✖";
  if (scenario.status === "new") return "•";
  return scenario.result.passes < scenario.result.runs.length ? "!" : "✔";
}

function row(scenario: ScenarioReport): string {
  const { result, interval, verdict } = scenario;
  const cells = [
    mark(scenario),
    `${escapeMarkdown(result.suite)} / ${escapeMarkdown(result.name)}${result.critical ? " (critical)" : ""}`,
    `${result.passes}/${result.runs.length} (${formatPercent(interval.rate)})`,
    `${formatPercent(interval.lower)}–${formatPercent(interval.upper)}`,
    verdict ? formatPercent(verdict.baselineRate) : "new",
    verdict ? formatDelta(verdict.delta) : "",
    verdict ? formatPValue(verdict.pValue).replace(/^p=?/, "") : "",
  ];
  return `| ${cells.join(" | ")} |`;
}

function failureNote(scenario: ScenarioReport): string {
  const run = scenario.result.runs.find((candidate) => !candidate.passed);
  const check = run?.checks.find((candidate) => !candidate.passed);
  const why = check
    ? ` First failure in run #${(run?.index ?? 0) + 1}: ${escapeMarkdown(check.label)}${check.detail ? `: ${escapeMarkdown(check.detail)}` : ""}`
    : "";
  return `- **${escapeMarkdown(scenario.result.key)}**: ${escapeMarkdown(scenario.reason)}.${why}`;
}

function headline(report: Report): string {
  const blocking = report.scenarios.filter((scenario) => scenario.blocking).length;
  if (blocking === 0) return "### ✔ agent-eval-ci: no regressions";
  return `### ✖ agent-eval-ci: ${blocking} blocking scenario${blocking === 1 ? "" : "s"}`;
}

export function renderMarkdown(report: Report): string {
  const { totals } = report;
  const lines = [
    COMMENT_MARKER,
    headline(report),
    "",
    "| | Scenario | Pass rate | 95% CI | Baseline | Δ pts | p |",
    "|---|---|---|---|---|---|---|",
    ...report.scenarios.map(row),
    "",
    `**Cost** ${formatUsd(totals.costUsd)} · **Tokens** ${formatTokens(totals.inputTokens + totals.outputTokens)} · **Runs** ${totals.runs} · **Duration** ${formatDuration(report.durationMs)}`,
  ];

  const notices = [...report.warnings];
  if (report.budget?.exceeded) {
    notices.push(
      `Budget of ${formatUsd(report.budget.limitUsd)} reached after ${formatUsd(report.budget.spentUsd)}; some runs were skipped.`,
    );
  }
  if (notices.length > 0) {
    lines.push("", "> [!WARNING]", ...notices.map((notice) => `> ${escapeMarkdown(notice)}`));
  }

  const failing = report.scenarios.filter((scenario) => scenario.blocking);
  if (failing.length > 0) {
    lines.push(
      "",
      "<details><summary>Why it failed</summary>",
      "",
      ...failing.slice(0, MAX_FAILURE_NOTES).map(failureNote),
      ...(failing.length > MAX_FAILURE_NOTES
        ? [`- and ${failing.length - MAX_FAILURE_NOTES} more, see the HTML report`]
        : []),
      "",
      "</details>",
    );
  }
  return `${lines.join("\n")}\n`;
}
