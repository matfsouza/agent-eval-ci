import { el } from "./dom.js";

const TICKS = 41;
const REST = 0.36;
/** How many ticks the rise around the handle spreads over. */
const SPREAD = 2.4;

/** Draws a range input as a ruler of strokes that rise around the handle. The real input stays on top, unseen. */
export class Slider {
  readonly #input: HTMLInputElement;
  readonly #ticks = Array.from({ length: TICKS }, () => el("i", {}));

  constructor(input: HTMLInputElement) {
    this.#input = input;
    const wrap = el("span", { class: "slider" });
    input.replaceWith(wrap);
    wrap.append(input, el("span", { class: "ruler", "aria-hidden": "true" }, ...this.#ticks));
    this.draw();
  }

  draw(): void {
    const { min, max, valueAsNumber } = this.#input;
    const at = ((valueAsNumber - Number(min)) / (Number(max) - Number(min))) * (TICKS - 1);
    const handle = Math.round(at);
    this.#ticks.forEach((tick, index) => {
      const rise = Math.exp(-(((index - handle) / SPREAD) ** 2));
      tick.style.transform = `scaleY(${(REST + (1 - REST) * rise).toFixed(3)})`;
      tick.className = index === handle ? "handle" : index < handle ? "filled" : "";
    });
  }
}
