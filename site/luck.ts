import { judgeRegression } from "../src/stats.js";
import { byId } from "./dom.js";
import { Dune } from "./dune.js";
import { percent, type Strings } from "./i18n.js";
import { Slider } from "./slider.js";

/** The fewest failures that block a change, for an agent that used to pass every time. */
function firstBlocked(runs: number): number {
  let failed = 1;
  while (failed < runs && !judge(runs, failed).regressed) failed++;
  return failed;
}

const judge = (runs: number, failed: number) =>
  judgeRegression({ passes: runs, runs }, { passes: runs - failed, runs });

/** The slider lab: the real regression test, against a baseline that always passed. */
export class LuckLab {
  readonly #runs = byId<HTMLInputElement>("runs");
  readonly #failures = byId<HTMLInputElement>("failures");
  readonly #sliders = [new Slider(this.#runs), new Slider(this.#failures)];
  readonly #dune = new Dune(byId<HTMLCanvasElement>("luck-dune"));
  #strings: Strings;

  constructor(strings: Strings) {
    this.#strings = strings;
    this.#runs.addEventListener("input", () => this.#render());
    this.#failures.addEventListener("input", () => this.#render());
    this.#render();
  }

  translate(strings: Strings): void {
    this.#strings = strings;
    this.#render();
  }

  #render(): void {
    const t = this.#strings;
    const runs = this.#runs.valueAsNumber;
    this.#failures.max = String(runs);
    const failed = this.#failures.valueAsNumber;
    const verdict = judge(runs, failed);
    const [state, title, reason] =
      failed === 0
        ? (["allowed", t.luckPerfect, t.luckPerfectReason] as const)
        : verdict.regressed
          ? (["blocked", t.luckWorse, t.luckWorseReason(percent(t, verdict.pValue))] as const)
          : -verdict.delta < 0.05
            ? (["unsure", t.luckSmall, t.luckSmallReason] as const)
            : (["unsure", t.luckNoise, t.luckNoiseReason(percent(t, verdict.pValue))] as const);
    byId("luck-sign").textContent = `${runs - failed}/${runs}`;
    byId("luck-answer").dataset["state"] = state;
    byId("luck-verdict").textContent = title;
    byId("luck-reason").textContent = reason;
    byId("runs-out").textContent = String(runs);
    byId("failures-out").textContent = String(failed);
    const limit = firstBlocked(runs);
    const mark = byId("limit");
    mark.textContent = t.luckLimit(limit);
    mark.style.setProperty("--at", String(limit / runs));
    for (const slider of this.#sliders) slider.draw();
    this.#dune.show(
      Array.from({ length: runs }, (_, run) => (run >= runs - failed ? "failed" : "passed")),
    );
  }
}
