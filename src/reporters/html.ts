import {
  formatDelta,
  formatDuration,
  formatPercent,
  formatPValue,
  formatTokens,
  formatUsd,
} from "../format.js";
import type { Report, ScenarioReport } from "../report.js";
import type { RunResult } from "../types.js";
import { escapeHtml as e } from "./escape.js";
import { dune } from "./html-dune.js";
import { ICON_SPRITE, icon } from "./html-icons.js";
import { HTML_STYLE } from "./html-style.js";

const MAX_RUNS_SHOWN = 10;
/** Past this the strokes stop being countable, and the pass rate says it better. */
const MAX_STROKES = 40;

const MARK = '<span class="mark" aria-hidden="true"><b>~\\</b><i>_</i></span>';

type Tone = "ok" | "bad" | "warn" | "new";

function tone(scenario: ScenarioReport): Tone {
  if (scenario.blocking) return "bad";
  if (scenario.status === "new") return "new";
  return scenario.result.passes < scenario.result.runs.length ? "warn" : "ok";
}

const TAGS: Record<Tone, string> = {
  ok: "Passed",
  bad: "Regressed",
  warn: "Within noise",
  new: "New",
};

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;
const minus = (text: string) => text.replace(/-/g, "\u2212");

/** "Dec 20, 2026, 10:00 UTC", readable without JavaScript and identical on every machine. */
function friendlyTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    hourCycle: "h23",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

function tag(scenario: ScenarioReport): string {
  const kind = tone(scenario);
  const label = scenario.status === "critical-failure" ? "Critical failure" : TAGS[kind];
  return `<span class="tag ${kind}">${label}</span>`;
}

/** Tall mark for the observed rate, bar for the 95% Wilson interval, thin tick for the baseline. */
function rate(scenario: ScenarioReport): string {
  const { interval, verdict } = scenario;
  const ci = `${formatPercent(interval.lower)}–${formatPercent(interval.upper)}`;
  const tick = verdict ? `<u style="left:${pct(verdict.baselineRate)}"></u>` : "";
  return `<div class="rate">${formatPercent(interval.rate)}<span class="plot ${tone(scenario)}" title="95% interval ${ci}"><s style="left:${pct(interval.lower)};width:${pct(interval.upper - interval.lower)}"></s>${tick}<i style="left:${pct(interval.rate)}"></i></span><span class="sr">95% interval ${ci}</span></div>`;
}

function comparison(scenario: ScenarioReport): string {
  const { verdict, interval } = scenario;
  if (!verdict) return '<span class="muted">No baseline yet</span>';
  return `${formatPercent(verdict.baselineRate)} → ${formatPercent(interval.rate)}<div class="muted">${minus(formatDelta(verdict.delta))} pts · ${formatPValue(verdict.pValue)}</div>`;
}

/** One stroke per run, in the order they ran. */
function strokes(runs: readonly RunResult[]): string {
  if (runs.length > MAX_STROKES) return "";
  const marks = runs.map((run) => (run.passed ? "<i></i>" : '<i class="f"></i>')).join("");
  return `<div class="runs" aria-hidden="true">${marks}</div>`;
}

function row(scenario: ScenarioReport): string {
  const { result } = scenario;
  return `<tr>
<td><div class="name">${e(result.name)}</div><div class="muted">${e(result.suite)}${result.critical ? ', <span class="critical">critical</span>' : ""}</div></td>
<td>${tag(scenario)}${tone(scenario) === "ok" ? "" : `<div class="muted reason">${e(scenario.reason)}</div>`}</td>
<td>${rate(scenario)}</td>
<td>${result.passes}/${result.runs.length}${strokes(result.runs)}</td>
<td>${comparison(scenario)}</td>
</tr>`;
}

function traceJson(run: RunResult): string {
  return JSON.stringify(run.trace, null, 2) ?? "";
}

function failedRun(run: RunResult): string {
  const checks = run.checks
    .map(
      (check) =>
        `<li class="${check.passed ? "ok" : "bad"}">${icon(check.passed ? "check" : "x")}<span>${e(check.label)}${check.detail ? `: ${e(check.detail)}` : ""}</span></li>`,
    )
    .join("");
  return `<details><summary>${icon("chevron", "icon chevron")}Run #${run.index + 1} <span class="muted">${formatDuration(run.trace.latencyMs)}</span></summary><div class="body"><ul class="checks">${checks}</ul><pre>${e(traceJson(run))}</pre></div></details>`;
}

function failures(scenario: ScenarioReport, open: boolean): string {
  const failed = scenario.result.runs.filter((run) => !run.passed);
  const shown = failed.slice(0, MAX_RUNS_SHOWN).map(failedRun).join("");
  const more =
    failed.length > MAX_RUNS_SHOWN
      ? `<p class="muted">${failed.length - MAX_RUNS_SHOWN} more failing runs in the JSON report.</p>`
      : "";
  return `<details${open ? " open" : ""}><summary>${icon("chevron", "icon chevron")}<b>${e(scenario.result.key)}</b> <span class="muted">${failed.length} of ${scenario.result.runs.length} runs failed</span></summary><div class="body">${shown}${more}</div></details>`;
}

function stat(label: string, value: string): string {
  return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
}

function note(text: string): string {
  return `<p class="note">${icon("warning")}<span>${text}</span></p>`;
}

const sandOf = (report: Report): string =>
  dune(report.scenarios.flatMap((scenario) => scenario.result.runs.map((run) => run.passed)));

function verdict(report: Report): string {
  const blocking = report.scenarios.filter((scenario) => scenario.blocking);
  if (blocking.length === 0) {
    const count = report.scenarios.length;
    return `<section class="verdict ok"><p><b>No regressions.</b> ${count} scenario${count === 1 ? "" : "s"} held up against the baseline.</p>${sandOf(report)}</section>`;
  }
  const critical = blocking.filter((scenario) => scenario.status === "critical-failure").length;
  const regressed = blocking.length - critical;
  const parts = [
    regressed > 0 ? `${regressed} regression${regressed === 1 ? "" : "s"}` : "",
    critical > 0 ? `${critical} critical failure${critical === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  return `<section class="verdict bad"><p><b>${blocking.length} blocking scenario${blocking.length === 1 ? "" : "s"}.</b> ${parts.join(" and ")}; this change should not merge as is.</p>${sandOf(report)}</section>`;
}

/** One self-contained file: no scripts, no external requests, every value escaped. */
export function renderHtml(report: Report): string {
  const withFailures = report.scenarios.filter(
    (scenario) => scenario.result.passes < scenario.result.runs.length,
  );
  const { totals } = report;
  const notices = [...report.warnings];
  if (report.budget?.exceeded) {
    notices.push(
      `Budget of ${formatUsd(report.budget.limitUsd)} reached after ${formatUsd(report.budget.spentUsd)}; some runs were skipped.`,
    );
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src data:">
<title>agent-eval-ci report</title>
<style>${HTML_STYLE}</style>
</head>
<body>
${ICON_SPRITE}
<main>
<header>
<h1>${MARK}agent-eval-ci</h1>
<p class="meta">Report generated <time datetime="${e(report.generatedAt)}" title="${e(report.generatedAt)}">${e(friendlyTime(report.generatedAt))}</time></p>
</header>
${verdict(report)}
<dl class="stats">
${stat("Scenarios", String(report.scenarios.length))}
${stat("Runs passed", `${totals.passes}<small>/${totals.runs}</small>`)}
${stat("Agent cost", formatUsd(totals.costUsd))}
${stat("Tokens", formatTokens(totals.inputTokens + totals.outputTokens))}
${stat("Duration", formatDuration(report.durationMs))}
</dl>
${notices.map((notice) => note(e(notice))).join("\n")}
<h2>Scenarios</h2>
<table>
<thead><tr><th>Scenario</th><th>Verdict</th><th>Pass rate</th><th>Runs</th><th>Baseline → now</th></tr></thead>
<tbody>${report.scenarios.map(row).join("")}</tbody>
</table>
<h2>Failing runs</h2>
${
  withFailures.length > 0
    ? `<div class="toggles">${withFailures.map((scenario) => failures(scenario, scenario.blocking)).join("")}</div>`
    : '<p class="muted">Every run passed.</p>'
}
<footer><p>In each pass rate, the tall mark is what was observed, the bar around it the 95% Wilson interval and the thin tick the baseline. Each stroke is one run: tall for a pass, short for a failure. Critical scenarios must pass every run.</p></footer>
</main>
</body>
</html>
`;
}
