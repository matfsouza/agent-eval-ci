import { baseline, suite } from "virtual:suite";
import type { Expectation } from "../src/config.js";
import { buildReport, type Report, type ScenarioReport } from "../src/report.js";
import { runSuite } from "../src/runner.js";
import type { RunResult } from "../src/types.js";
import { createDemoTarget, judge, type Variant } from "./agents.js";
import { byId, el } from "./dom.js";
import { Dune } from "./dune.js";
import { percent, type Strings } from "./i18n.js";

const PACE_MS = 190;
const TOTAL = suite.scenarios.reduce((sum, scenario) => sum + (scenario.runs ?? suite.runs), 0);

type Tone = "waiting" | "passed" | "noise" | "worse";

function toneOf(scenario: ScenarioReport | undefined): Tone {
  if (!scenario) return "waiting";
  if (scenario.blocking) return "worse";
  return scenario.result.passes < scenario.result.runs.length ? "noise" : "passed";
}

function describe(expectation: Expectation): string {
  const [[name, value]] = Object.entries(expectation) as [[string, unknown]];
  const text =
    typeof value === "object" && value !== null && "name" in value
      ? String(value.name)
      : JSON.stringify(value);
  return `${name}: ${text}`;
}

export class Playground {
  readonly #label = byId("run-label");
  readonly #dune = new Dune(byId<HTMLCanvasElement>("run-dune"));
  readonly #cells: HTMLElement[][] = [];
  #strings: Strings;
  #report: Report | undefined;
  #done = 0;
  #passes = 0;
  #running = false;

  constructor(strings: Strings) {
    this.#strings = strings;
    const form = byId<HTMLFormElement>("controls");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void this.#run(new FormData(form).get("variant") as Variant);
    });
    form.addEventListener("change", () => {
      if (!this.#running) this.#reset();
    });
    this.#reset();
  }

  translate(strings: Strings): void {
    this.#strings = strings;
    this.#render();
  }

  #reset(): void {
    this.#report = undefined;
    this.#done = 0;
    this.#passes = 0;
    this.#cells.length = 0;
    this.#render();
  }

  async #run(variant: Variant): Promise<void> {
    if (this.#running) return;
    this.#running = true;
    this.#reset();
    try {
      const results = await runSuite(suite, {
        target: createDemoTarget(variant, PACE_MS),
        judge,
        concurrency: 4,
        onProgress: ({ scenario, run, passed, completed }) => {
          this.#done = completed;
          if (passed) this.#passes++;
          const row = suite.scenarios.findIndex(({ name }) => name === scenario);
          this.#cells[row]?.[run]?.classList.add(passed ? "pass" : "fail");
          this.#renderOutcome();
        },
      });
      this.#report = buildReport(results, baseline);
    } finally {
      this.#running = false;
      this.#render();
    }
  }

  #render(): void {
    const open = new Set(
      [...document.querySelectorAll<HTMLElement>("#scenarios details[open]")].map(
        (details) => details.dataset["row"],
      ),
    );
    byId("scenarios").replaceChildren(
      ...suite.scenarios.map((_, row) => this.#renderScenario(row, open.has(String(row)))),
    );
    byId("controls").toggleAttribute("inert", this.#running);
    byId("scenarios").classList.toggle("done", this.#report !== undefined);
    this.#renderOutcome();
  }

  #renderOutcome(): void {
    const t = this.#strings;
    const scenarios = this.#report?.scenarios ?? [];
    const worse = scenarios.filter((scenario) => scenario.blocking).length;
    const failed = this.#report ? this.#report.totals.runs - this.#report.totals.passes : 0;
    const [state, title, summary] = this.#running
      ? (["running", t.progress, t.progressSummary(this.#done, TOTAL)] as const)
      : !this.#report
        ? (["idle", t.idle, t.idleSummary] as const)
        : worse > 0
          ? (["blocked", t.blocked, t.blockedSummary(worse)] as const)
          : failed > 0
            ? (["allowed", t.allowed, t.noiseSummary(failed)] as const)
            : (["allowed", t.allowed, t.allowedSummary] as const);
    byId("outcome").dataset["state"] = state;
    byId("outcome").ariaBusy = String(this.#running);
    byId("run-sign").textContent = `${this.#passes}/${TOTAL}`;
    byId("verdict").textContent = title;
    byId("summary").textContent = summary;
    this.#dune.show(
      this.#cells.flat().map(({ classList }) => {
        if (classList.contains("fail")) return "failed";
        return classList.contains("pass") ? "passed" : "waiting";
      }),
    );
    this.#label.textContent = this.#running ? t.running : this.#report ? t.again : t.run;
  }

  #renderScenario(row: number, open: boolean): HTMLElement {
    const t = this.#strings;
    const scenario = suite.scenarios[row] as (typeof suite.scenarios)[number];
    const report = this.#report?.scenarios[row];
    const tone = toneOf(report);
    const runs = scenario.runs ?? suite.runs;
    const previous = this.#cells[row];
    const cells = Array.from({ length: runs }, (_, run) => {
      const cell = el("i", { class: "cell" });
      const old = previous?.[run];
      if (old) cell.className = old.className;
      return cell;
    });
    this.#cells[row] = cells;

    const details = el(
      "details",
      { "data-row": String(row), "data-tone": tone },
      el(
        "summary",
        {},
        el(
          "span",
          { class: "name" },
          t.names[row] ?? scenario.name,
          scenario.critical && " ",
          scenario.critical && el("em", {}, t.critical),
        ),
        el("span", { class: "cells", "aria-hidden": "true" }, ...cells),
        el(
          "span",
          { class: "rate" },
          report ? `${report.result.passes}/${report.result.runs.length}` : "",
        ),
        el("span", { class: "tag" }, this.#running ? t.running : t[tone]),
      ),
      this.#renderDetails(scenario.expect, report),
    );
    details.open = open;
    return el("li", {}, details);
  }

  #reason(report: ScenarioReport): string {
    const t = this.#strings;
    const { passes, runs } = report.result;
    const failed = runs.length - passes;
    if (failed === 0) return t.reasonPassed;
    if (report.status === "critical-failure") return t.reasonCritical(failed, runs.length);
    const p = percent(t, report.verdict?.pValue ?? 1);
    return report.blocking
      ? t.reasonWorse(Math.round((report.verdict?.delta ?? 0) * -100), p)
      : t.reasonNoise(p);
  }

  #renderDetails(expectations: Expectation[], report: ScenarioReport | undefined): HTMLElement {
    const t = this.#strings;
    const failure = report?.result.runs.find((run) => !run.passed);
    return el(
      "div",
      { class: "body" },
      report && el("p", { class: "reason" }, this.#reason(report)),
      el("h4", {}, t.checks),
      el(
        "ul",
        {},
        ...expectations.map((expectation, index) => {
          const check = failure?.checks[index];
          return el(
            "li",
            { class: check ? (check.passed ? "pass" : "fail") : "" },
            el("code", {}, describe(expectation)),
            check?.passed === false && check.detail ? el("small", {}, check.detail) : undefined,
          );
        }),
      ),
      failure && this.#renderFailure(failure),
    );
  }

  #renderFailure(run: RunResult): HTMLElement {
    const t = this.#strings;
    return el(
      "div",
      { class: "failure" },
      el("h4", {}, t.failing(run.index + 1)),
      el(
        "dl",
        {},
        el("dt", {}, t.tools),
        el("dd", {}, el("code", {}, run.trace.toolCalls.map((call) => call.name).join(", "))),
        el("dt", {}, t.answer),
        el("dd", { lang: "en" }, String(run.trace.output)),
      ),
    );
  }
}
