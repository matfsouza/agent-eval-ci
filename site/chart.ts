/**
 * The picture at the top of the page: an agent's pass rate over time, drawn like a dune.
 * While the ridge wobbles inside the band it is luck; once it slides out of the band it is not.
 */
import { dust, noise, random, sand, smooth, startAscii } from "./ascii.js";

const DRAW_MS = 2600;
const BAND = { top: 0.96, bottom: 0.58 };
const FALL = { from: 0.6, to: 0.7 };

/** Pass rate at a point of the chart, both from 0 to 1. */
function passRate(across: number): number {
  const wobble = noise(across * 14 + 3) * 0.085 + noise(across * 46) * 0.03;
  return 0.79 + wobble - smooth((across - FALL.from) / (FALL.to - FALL.from)) * 0.48;
}

export function startChart(canvas: HTMLCanvasElement): void {
  startAscii(canvas, (grid, elapsed) => {
    const { columns, rows, calm, lift, put } = grid;
    const height = (across: number) => (1 - passRate(across)) * rows - lift(across * columns) * 2.6;
    const bandTop = Math.round((1 - BAND.top) * rows);
    const bandBottom = Math.round((1 - BAND.bottom) * rows);
    const drawn = calm ? columns : smooth(elapsed / DRAW_MS) * columns;

    for (let x = 0; x < columns; x++) {
      const ridge = x <= drawn ? height(x / columns) : rows;
      const top = Math.floor(ridge);
      for (let y = bandTop; y < Math.min(top, bandBottom); y++) {
        if ((x + (y % 2) * 3) % 6 === 0) put(x, y, ".", "pass");
      }
      if (top > bandBottom && x % 3 < 2) put(x, bandBottom, "-", "pass");
      if (x > drawn) continue;
      const slope = height((x + 1) / columns) - height((x - 1) / columns);
      // Judged on the calm height, so lifting the sand never changes its colour.
      const tone = Math.floor(ridge + lift(x) * 2.6) > bandBottom ? "fail" : "pass";
      sand(grid, x, ridge, slope, tone, elapsed);
      dust(grid, x, ridge, tone, elapsed);
    }

    // Grains that roll down the slide.
    if (drawn < columns || calm) return;
    for (let grain = 0; grain < 7; grain++) {
      const at = (elapsed / 2400 + random(grain + 5)) % 1;
      const across = FALL.from + (FALL.to - FALL.from) * 1.5 * at ** 1.4;
      const bounce = Math.abs(Math.sin(at * 16 + grain)) * 2.2 * (1 - at);
      put(Math.round(across * columns), Math.floor(height(across) - 1 - bounce), "o", "fail");
    }
  });
}
