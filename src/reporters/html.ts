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
import { HTML_STYLE } from "./html-style.js";

const MAX_RUNS_SHOWN = 10;

type Tone = "ok" | "bad" | "warn" | "new";

function tone(scenario: ScenarioReport): Tone {
  if (scenario.blocking) return "bad";
  if (scenario.status === "new") return "new";
  return scenario.result.passes < scenario.result.runs.length ? "warn" : "ok";
}

const MARKS: Record<Tone, string> = { ok: "✔", bad: "✖", warn: "!", new: "•" };

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;

function bar(scenario: ScenarioReport, kind: Tone): string {
  const { interval, verdict } = scenario;
  const band = `<s style="left:${pct(interval.lower)};width:${pct(interval.upper - interval.lower)}"></s>`;
  const tick = verdict ? `<u style="left:${pct(verdict.baselineRate)}"></u>` : "";
  return `<div class="rate ${kind}" title="95% CI ${formatPercent(interval.lower)}–${formatPercent(interval.upper)}">${band}<i style="width:${pct(interval.rate)}"></i>${tick}</div>`;
}

function row(scenario: ScenarioReport): string {
  const { result, verdict } = scenario;
  const kind = tone(scenario);
  const comparison = verdict
    ? `${formatPercent(verdict.baselineRate)} · ${formatDelta(verdict.delta)} pts · ${formatPValue(verdict.pValue)}`
    : "no baseline";
  return `<tr>
<td class="mark ${kind}">${MARKS[kind]}</td>
<td><div class="name">${e(result.name)}${result.critical ? '<span class="tag">critical</span>' : ""}</div><div class="suite">${e(result.suite)}</div></td>
<td>${bar(scenario, kind)}</td>
<td class="num">${result.passes}/${result.runs.length}</td>
<td class="num hide">${e(comparison)}</td>
<td class="why${scenario.blocking ? " bad" : ""}">${e(scenario.reason)}</td>
</tr>`;
}

function traceJson(run: RunResult): string {
  return JSON.stringify(run.trace, null, 2) ?? "";
}

function failedRun(run: RunResult): string {
  const checks = run.checks
    .map(
      (check) =>
        `<div class="check ${check.passed ? "ok" : "bad"}">${check.passed ? "✔" : "✖"} ${e(check.label)}${check.detail ? `: ${e(check.detail)}` : ""}</div>`,
    )
    .join("");
  return `<details><summary>Run #${run.index + 1} <span class="why">${formatDuration(run.trace.latencyMs)}</span></summary><div class="runs">${checks}<pre>${e(traceJson(run))}</pre></div></details>`;
}

function failures(scenario: ScenarioReport, open: boolean): string {
  const failed = scenario.result.runs.filter((run) => !run.passed);
  const shown = failed.slice(0, MAX_RUNS_SHOWN).map(failedRun).join("");
  const more =
    failed.length > MAX_RUNS_SHOWN
      ? `<div class="empty">${failed.length - MAX_RUNS_SHOWN} more failing runs in the JSON report.</div>`
      : "";
  return `<details${open ? " open" : ""}><summary><b>${e(scenario.result.key)}</b> <span class="why">${failed.length} of ${scenario.result.runs.length} runs failed</span></summary><div class="runs">${shown}${more}</div></details>`;
}

function stat(value: string, label: string): string {
  return `<div class="stat"><b>${e(value)}</b><span>${e(label)}</span></div>`;
}

/** One self-contained file: no scripts, no external requests, every value escaped. */
export function renderHtml(report: Report): string {
  const blocking = report.scenarios.filter((scenario) => scenario.blocking).length;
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
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>agent-eval-ci report</title>
<style>${HTML_STYLE}</style>
</head>
<body>
<main>
<header>
<div><h1>agent-eval-ci</h1><div class="meta">${e(report.generatedAt)}</div></div>
<span class="pill ${blocking > 0 ? "bad" : "ok"}">${blocking > 0 ? `${blocking} blocking` : "No regressions"}</span>
</header>
<section>
<div class="stats">
${stat(String(report.scenarios.length), "scenarios")}
${stat(`${totals.passes}/${totals.runs}`, "runs passed")}
${stat(formatUsd(totals.costUsd), "agent cost")}
${stat(formatTokens(totals.inputTokens + totals.outputTokens), "tokens")}
${stat(formatDuration(report.durationMs), "duration")}
</div>
${notices.map((notice) => `<div class="notice">${e(notice)}</div>`).join("\n")}
</section>
<section>
<h2>Scenarios</h2>
<div class="card"><table>
<thead><tr><th></th><th>Scenario</th><th>Pass rate</th><th class="num">Runs</th><th class="num hide">Baseline</th><th>Verdict</th></tr></thead>
<tbody>${report.scenarios.map(row).join("")}</tbody>
</table></div>
</section>
<section>
<h2>Failing runs</h2>
<div class="card">${
    withFailures.length > 0
      ? withFailures.map((scenario) => failures(scenario, scenario.blocking)).join("")
      : '<div class="empty">Every run passed.</div>'
  }</div>
</section>
<footer>Bars show the observed pass rate; the shaded band is the 95% Wilson interval and the tick marks the baseline.</footer>
</main>
</body>
</html>
`;
}
