import { dust, noise, RAMP, random, sand, startAscii } from "./ascii.js";
import { pointer } from "./pointer.js";

const TURN_MS = 26_000;
/** Longitude, latitude and radius, in radians. */
const CRATERS = [
  [0.4, -0.35, 0.3],
  [1.5, 0.3, 0.38],
  [2.5, -0.5, 0.24],
  [3.3, 0.15, 0.32],
  [4.3, -0.2, 0.4],
  [5.3, 0.45, 0.26],
  [5.8, -0.6, 0.2],
] as const;

/** Craters are dark inside with a bright rim. */
function relief(longitude: number, latitude: number): number {
  for (const [at, height, radius] of CRATERS) {
    const across = Math.cos(longitude - at);
    const distance = Math.acos(
      Math.min(
        1,
        Math.sin(latitude) * Math.sin(height) + Math.cos(latitude) * Math.cos(height) * across,
      ),
    );
    if (distance < radius * 0.75) return -2.6;
    if (distance < radius) return 1.6;
  }
  return 0;
}

type Light = [x: number, y: number, z: number];

/** Light from the upper left, until there is a pointer to come from. */
function sunFor(canvas: HTMLCanvasElement): () => Light {
  const light: Light = [-0.55, -0.45, 0.7];
  return () => {
    const box = canvas.getBoundingClientRect();
    const x = pointer.x - box.left - box.width / 2;
    const y = pointer.y - box.top - box.height / 2;
    const far = Math.hypot(x, y) + box.height * 0.35;
    const target = pointer.over ? [(x / far) * 0.8, (y / far) * 0.8, 0.62] : [-0.55, -0.45, 0.7];
    for (const axis of [0, 1, 2] as const) {
      light[axis] += ((target[axis] as number) - light[axis]) * 0.14;
    }
    return light;
  };
}

const shade = (level: number): string =>
  RAMP[Math.min(9, Math.max(1, Math.round(level)))] as string;

/** A slowly turning moon. Its bright side faces the pointer. */
export function startMoon(canvas: HTMLCanvasElement): void {
  const sun = sunFor(canvas);
  startAscii(canvas, ({ columns, rows, put }, elapsed) => {
    const light = sun();
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = ((column + 0.5) / columns) * 2 - 1;
        const y = ((row + 0.5) / rows) * 2 - 1;
        const flat = x * x + y * y;
        if (flat > 0.96) continue;
        const z = Math.sqrt(1 - flat);
        const lit = Math.max(0, x * light[0] + y * light[1] + z * light[2]);
        const turn = Math.atan2(x, z) + (elapsed / TURN_MS) * Math.PI * 2;
        const tilt = Math.asin(y);
        const seas =
          noise(Math.sin(turn) * 2.6 + tilt * 3.1 + 40) +
          noise(Math.cos(turn) * 3.4 - tilt * 2 + 9);
        put(column, row, shade(lit * (8.6 + relief(turn, tilt)) + seas * 0.9), "moon");
      }
    }
  });
}

const RING = { inner: 1.35, gap: 1.78, outer: 2.2, flat: 0.2, lean: -0.24, turnMs: 5200 };
/** The planet's radius, as a share of the canvas height. */
const PLANET = 0.33;

/** A banded planet with rings of drifting rock. */
export function startPlanet(canvas: HTMLCanvasElement): void {
  const sun = sunFor(canvas);
  startAscii(canvas, ({ columns, rows, cell, put }, elapsed) => {
    const light = sun();
    const radius = rows * cell.height * PLANET;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = ((column + 0.5 - columns / 2) * cell.width) / radius;
        const y = ((row + 0.5 - rows / 2) * cell.height) / radius;
        const along = x * Math.cos(RING.lean) + y * Math.sin(RING.lean);
        const up = y * Math.cos(RING.lean) - x * Math.sin(RING.lean);
        const flat = x * x + y * y;

        const orbit = Math.hypot(along, up / RING.flat);
        const ringed =
          orbit > RING.inner && orbit < RING.outer && Math.abs(orbit - RING.gap) > 0.07;
        if (ringed && (up > 0 || flat > 1)) {
          const angle = Math.atan2(up / RING.flat, along) - (elapsed / RING.turnMs / orbit) * 2;
          const rock = random(Math.floor(angle * 14) * 3.7 + Math.floor(orbit * 9) * 17.3);
          put(column, row, shade(3.4 + rock * 3.6), "star");
        } else if (flat < 0.97) {
          const lit = Math.max(0, x * light[0] + y * light[1] + Math.sqrt(1 - flat) * light[2]);
          const band =
            noise(up * 5.5 + 20) * 1.8 + noise(along * 3 + elapsed / 2600 + up * 9) * 0.7;
          put(column, row, shade(lit * 8.4 + band), "moon");
        }
      }
    }
  });
}

/** Low dunes across the bottom of the page. */
export function startGround(canvas: HTMLCanvasElement): void {
  startAscii(canvas, (grid, elapsed) => {
    const { columns, rows } = grid;
    const ridge = (x: number) =>
      (0.42 + noise(x * 0.035 + 7) * 0.3 + noise(x * 0.13) * 0.08) * rows - grid.lift(x) * 1.8;
    for (let x = 0; x < columns; x++) {
      sand(grid, x, ridge(x), ridge(x + 1) - ridge(x - 1), "pass", elapsed);
      dust(grid, x, ridge(x), "pass", elapsed);
    }
  });
}
