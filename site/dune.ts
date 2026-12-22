import { dust, noise, sand, startAscii, type Tone } from "./ascii.js";

const HIGH = 0.86;
const LOW = 0.36;
/** How far a slope reaches to each side, as a share of the width. */
const SLIDE = 0.03;
const EASE = 0.2;

export type Run = "passed" | "failed" | "waiting";

/** A dune with one stretch of sand per test run. Runs that fail cave in; the sand flows there. */
export class Dune {
  readonly #repaint: () => void;
  #runs: Run[] = [];
  #ridge: number[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.#repaint = startAscii(canvas, (grid, elapsed) => {
      const { columns, rows, calm } = grid;
      const settled = calm || this.#ridge.length !== columns;
      this.#ridge = Array.from({ length: columns }, (_, x) => {
        const target = (1 - this.#height((x + 0.5) / columns)) * rows;
        const now = this.#ridge[x] ?? target;
        return settled ? target : now + (target - now) * EASE;
      });
      this.#ridge.forEach((ridge, x) => {
        const slope = (this.#ridge[x + 1] ?? ridge) - (this.#ridge[x - 1] ?? ridge);
        const tone = this.#tone(x, columns);
        const top = ridge - grid.lift(x) * 2;
        sand(grid, x, top, slope, tone, elapsed);
        dust(grid, x, top, tone, elapsed);
      });
    });
  }

  show(runs: Run[]): void {
    this.#runs = runs;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) this.#repaint();
  }

  /** Averages the runs around a point, so sand slides into a gap instead of dropping off a wall. */
  #height(across: number): number {
    let sum = 0;
    let weights = 0;
    for (let step = -4; step <= 4; step++) {
      const at = Math.min(0.9999, Math.max(0, across + (step / 4) * SLIDE));
      const weight = 5 - Math.abs(step);
      sum += weight * (this.#at(at) === "failed" ? LOW : HIGH);
      weights += weight;
    }
    return sum / weights + noise(across * 13 + 2) * 0.07 + noise(across * 41) * 0.03;
  }

  #at(across: number): Run | undefined {
    return this.#runs[Math.floor(across * this.#runs.length)];
  }

  /** A column can cover more than one run on a narrow screen; a failure among them always shows. */
  #tone(column: number, columns: number): Tone {
    const share = this.#runs.length / columns;
    const from = Math.floor(column * share);
    const covered = this.#runs.slice(from, Math.max(from + 1, Math.floor((column + 1) * share)));
    if (covered.includes("failed")) return "fail";
    return covered.includes("passed") ? "pass" : "rest";
  }
}
