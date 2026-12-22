/**
 * The dune at the top of the HTML report: one stretch of sand per run, in order. Passing runs
 * stand tall, failing runs cave in. Wind is a handful of frames that CSS shows in turn, because
 * the report ships no scripts.
 */
const ROWS = 14;
const FRAMES = 10;
const CELL = { width: 6, height: 10.5 };
const RAMP = ".:-=+*#%@";
const HIGH = 0.84;
const LOW = 0.34;
/** How far a slope reaches to each side, as a share of the width. */
const SLIDE = 0.03;

const smooth = (t: number): number => t * t * (3 - 2 * t);

function random(n: number): number {
  const value = Math.sin(n * 127.1) * 43_758.5453;
  return value - Math.floor(value);
}

function noise(at: number): number {
  const cell = Math.floor(at);
  return (random(cell) + (random(cell + 1) - random(cell)) * smooth(at - cell)) * 2 - 1;
}

/** Averages the runs around a point, so sand slides into a gap instead of dropping off a wall. */
function height(runs: readonly boolean[], across: number): number {
  let sum = 0;
  for (let step = -4; step <= 4; step++) {
    const at = Math.min(0.9999, Math.max(0, across + (step / 4) * SLIDE));
    sum += (5 - Math.abs(step)) * (runs[Math.floor(at * runs.length)] ? HIGH : LOW);
  }
  return sum / 25 + noise(across * 13 + 2) * 0.07 + noise(across * 41) * 0.03;
}

/** A column can cover more than one run; a failure among them always shows. */
function failedAt(runs: readonly boolean[], column: number, columns: number): boolean {
  const from = Math.floor((column * runs.length) / columns);
  const to = Math.max(from + 1, Math.floor(((column + 1) * runs.length) / columns));
  return runs.slice(from, to).includes(false);
}

function glyph(ridges: readonly number[], x: number, y: number, phase: number): string {
  const ridge = ridges[x] as number;
  const top = Math.floor(ridge);
  if (y < top) return " ";
  if (y === top) {
    const slope = (ridges[x + 1] ?? ridge) - (ridges[x - 1] ?? ridge);
    if (Math.abs(slope) > 0.7) return slope > 0 ? "\\" : "/";
    const step = ridge - top;
    return step < 0.34 ? '"' : step < 0.67 ? "~" : "_";
  }
  const fade = 1 - (y - top) / (ROWS - top);
  const wind = Math.sin(x * 0.11 - phase + y * 0.42) * 0.9;
  const grain = (random(x * 3.7 + y * 91.3) - 0.5) * 2.2;
  const level = Math.round(fade ** 1.25 * 9.4 + wind + grain);
  return RAMP[Math.min(RAMP.length, Math.max(1, level)) - 1] as string;
}

function picture(runs: readonly boolean[], columns: number, className: string): string {
  const width = columns * CELL.width;
  const cells = Array.from({ length: columns }, (_, x) => x);
  const ridges = cells.map((x) => (1 - height(runs, (x + 0.5) / columns)) * ROWS);
  const failed = cells.map((x) => failedAt(runs, x, columns));

  const frames = Array.from({ length: FRAMES }, (_, frame) => {
    const phase = (frame / FRAMES) * Math.PI * 2;
    const lines = Array.from({ length: ROWS }, (_, y) => {
      const row = cells.map((x) => glyph(ridges, x, y, phase));
      return [false, true].map((fail) => {
        const text = row.map((char, x) => (failed[x] === fail ? char : " ")).join("");
        if (text.trim() === "") return "";
        // A fixed length keeps the columns aligned whatever monospace font the reader has.
        return `<text${fail ? ' class="f"' : ""} y="${(y + 0.8) * CELL.height}" textLength="${width}" xml:space="preserve">${text.replaceAll('"', "&quot;")}</text>`;
      });
    });
    return `<g>${lines.flat().join("")}</g>`;
  });
  return `<svg class="dune ${className}" viewBox="0 0 ${width} ${ROWS * CELL.height}" aria-hidden="true">${frames.join("")}</svg>`;
}

/** Two sizes of the same dune, so its characters stay readable on a phone. */
export function dune(runs: readonly boolean[]): string {
  if (runs.length === 0) return "";
  return picture(runs, 150, "wide") + picture(runs, 58, "slim");
}

/** Keeps the frame count and the stylesheet in step. */
export const DUNE_STYLE = `.dune g{visibility:hidden}.dune g:first-child{visibility:visible}
@media (prefers-reduced-motion:no-preference){.dune g{animation:wind ${FRAMES * 0.42}s step-end infinite}
${Array.from({ length: FRAMES }, (_, frame) => `.dune g:nth-child(${frame + 1}){animation-delay:${((frame - FRAMES) * 0.42).toFixed(2)}s}`).join("")}}
@keyframes wind{0%{visibility:visible}${100 / FRAMES}%,100%{visibility:hidden}}`;
