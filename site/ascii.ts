/** Draws moving sand with characters: a grid on a canvas, repainted only while it is on screen. */

const FRAME_MS = 1000 / 20;
/** A device whose frames take this long gets a slower picture, so scrolling and typing stay quick. */
const STRAINED_MS = 40;
const REST_MS = 130;
/** Columns to each side that a passing pointer disturbs. */
const LIFT_SPREAD = 9;
/** From empty to solid. */
export const RAMP = " .:-=+*#%@";
const GLYPHS = `${RAMP}_~"/\\o`;
const TONES = ["pass", "fail", "rest", "moon", "star", "ink"] as const;

export type Tone = (typeof TONES)[number];

export interface Grid {
  columns: number;
  rows: number;
  /** Size of a character in CSS pixels. */
  cell: { width: number; height: number };
  /** True when the visitor asked for less motion: paint the final picture at once. */
  calm: boolean;
  /** How far the sand is lifted at a column by a pointer passing over it, from 0 to 1. */
  lift(x: number): number;
  put(x: number, y: number, glyph: string, tone: Tone): void;
  /** Hides whatever is behind a column, from a row down. */
  cover(x: number, y: number): void;
}

export const smooth = (t: number): number => {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
};

export function random(n: number): number {
  const value = Math.sin(n * 127.1) * 43_758.5453;
  return value - Math.floor(value);
}

export function noise(at: number): number {
  const cell = Math.floor(at);
  return (random(cell) + (random(cell + 1) - random(cell)) * smooth(at - cell)) * 2 - 1;
}

/** One column of sand. `ridge` is its top in rows; `slope` is how much it drops to the right. */
export function sand(
  { rows, put, cover }: Grid,
  x: number,
  ridge: number,
  slope: number,
  tone: Tone,
  elapsed: number,
): void {
  const top = Math.floor(ridge);
  const step = ridge - top;
  const flat = step < 0.34 ? '"' : step < 0.67 ? "~" : "_";
  cover(x, top + 0.5);
  put(x, top, slope > 0.7 ? "\\" : slope < -0.7 ? "/" : flat, tone);

  for (let y = top + 1; y < rows; y++) {
    // Packed under the ridge, thinning towards the ground, with wind running through it.
    const fade = 1 - (y - top) / (rows - top);
    const wind = Math.sin(x * 0.11 - elapsed / 1100 + y * 0.42) * 0.9;
    const grain = (random(x * 3.7 + y * 91.3) - 0.5) * 2.2;
    const level = Math.round(fade ** 1.25 * 9.4 + wind + grain);
    put(x, y, RAMP[Math.min(RAMP.length - 1, Math.max(1, level))] as string, tone);
  }
}

/** Dust that hangs over the ridge where a pointer lifted it. */
export function dust(
  { lift, put }: Grid,
  x: number,
  ridge: number,
  tone: Tone,
  elapsed: number,
): void {
  const raised = lift(x);
  if (raised < 0.1) return;
  for (let grain = 0; grain < 2; grain++) {
    const life = (elapsed / 1300 + random(x * 5.1 + grain * 17)) % 1;
    if (random(x * 2.3 + grain * 9) > raised * 0.6) continue;
    put(x, Math.floor(ridge - 1 - life * 6 * raised), life < 0.4 ? ":" : ".", tone);
  }
}

interface Options {
  /** While it says so, paint on every frame the screen shows. */
  hurry?: () => boolean;
  /** For a big canvas with few characters: stamp them one by one instead of building an image. */
  sparse?: boolean;
}

/** Keeps `paint` running on the canvas and returns a function that repaints right away. */
export function startAscii(
  canvas: HTMLCanvasElement,
  paint: (grid: Grid, elapsed: number) => void,
  { hurry = () => false, sparse = false }: Options = {},
): () => void {
  const context = canvas.getContext("2d");
  if (!context) return () => undefined;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const atlas = document.createElement("canvas");
  let cellWidth = 1;
  let cellHeight = 1;
  let columns = 0;
  let rows = 0;
  let frame = 0;
  let last = 0;
  let started = 0;
  let ratio = 1;
  let strain = 0;
  let previous = 0;
  let image = new ImageData(1, 1);
  let pixels = new Uint32Array(1);
  let glyphs = new Uint32Array(1);
  let paper = 0;
  const pointer = { x: 0, target: 0, strength: 0, over: false };

  const lift: Grid["lift"] = (x) =>
    pointer.strength * Math.exp(-(((x - pointer.x) / LIFT_SPREAD) ** 2));

  const put: Grid["put"] = (x, y, glyph, tone) => {
    const index = GLYPHS.indexOf(glyph);
    if (index < 1 || y <= -1 || y >= rows) return;
    const left = Math.round(x * cellWidth);
    const top = Math.round(y * cellHeight);
    const from = index * cellWidth;
    const line = TONES.indexOf(tone) * cellHeight;
    if (sparse) {
      context.drawImage(atlas, from, line, cellWidth, cellHeight, left, top, cellWidth, cellHeight);
      return;
    }
    const wide = Math.min(cellWidth, canvas.width - left);
    const tall = Math.min(cellHeight, canvas.height - top);
    for (let row = 0; row < tall; row++) {
      const source = (line + row) * atlas.width + from;
      const target = (top + row) * canvas.width + left;
      for (let column = 0; column < wide; column++) {
        const ink = glyphs[source + column] as number;
        if (ink) pixels[target + column] = ink;
      }
    }
  };

  const cover: Grid["cover"] = (x, y) => {
    const top = Math.round(y * cellHeight);
    const left = x * cellWidth;
    const right = Math.min(left + cellWidth, canvas.width);
    for (let row = top; row < canvas.height; row++) {
      pixels.fill(paper, row * canvas.width + left, row * canvas.width + right);
    }
  };

  const repaint = (): void => {
    if (columns === 0 || rows === 0) return;
    if (sparse) context.clearRect(0, 0, canvas.width, canvas.height);
    else pixels.fill(0);
    paint(
      {
        columns,
        rows,
        cell: { width: cellWidth / ratio, height: cellHeight / ratio },
        calm: calm.matches,
        lift,
        put,
        cover,
      },
      started ? performance.now() - started : 0,
    );
    if (!sparse) context.putImageData(image, 0, 0);
  };

  const resize = (): void => {
    const style = getComputedStyle(canvas);
    ratio = Math.min(devicePixelRatio || 1, 2);
    const size = Number.parseFloat(style.fontSize) * ratio;
    const font = `600 ${size}px ${style.fontFamily}`;
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.font = font;
    if (canvas.width === 0 || canvas.height === 0) {
      columns = 0;
      return;
    }
    context.fillStyle = style.getPropertyValue("--paper");
    context.fillRect(0, 0, 1, 1);
    paper = new Uint32Array(context.getImageData(0, 0, 1, 1).data.buffer)[0] as number;
    context.clearRect(0, 0, 1, 1);
    image = context.createImageData(canvas.width, canvas.height);
    pixels = new Uint32Array(image.data.buffer);
    cellWidth = Math.max(1, Math.round(context.measureText("#").width));
    cellHeight = Math.max(1, Math.round(size * 1.02));
    columns = Math.ceil(canvas.width / cellWidth);
    rows = Math.ceil(canvas.height / cellHeight);

    // Every character once per colour, so a frame only copies pixels.
    atlas.width = cellWidth * GLYPHS.length;
    atlas.height = cellHeight * TONES.length;
    const ink = atlas.getContext("2d");
    if (!ink) return;
    ink.font = font;
    ink.textBaseline = "middle";
    TONES.forEach((tone, line) => {
      ink.fillStyle = style.getPropertyValue(`--${tone}`);
      [...GLYPHS].forEach((glyph, index) => {
        ink.fillText(glyph, index * cellWidth, (line + 0.5) * cellHeight);
      });
    });
    if (!sparse) {
      glyphs = new Uint32Array(ink.getImageData(0, 0, atlas.width, atlas.height).data.buffer);
    }
    repaint();
  };

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    strain += (Math.min(250, now - previous) - strain) * 0.06;
    previous = now;
    const strained = strain > STRAINED_MS;
    if (now - last < (strained ? REST_MS : FRAME_MS) && (strained || !hurry())) return;
    last = now;
    started ||= now;
    pointer.x += (pointer.target - pointer.x) * 0.3;
    pointer.strength += ((pointer.over ? 1 : 0) - pointer.strength) * 0.14;
    repaint();
  };

  canvas.addEventListener("pointermove", ({ offsetX }) => {
    pointer.target = (offsetX / canvas.clientWidth) * columns;
    if (pointer.strength < 0.05) pointer.x = pointer.target;
    pointer.over = true;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.over = false;
  });
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(resize).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  void document.fonts.load('600 12px "JetBrains Mono"').then(resize);
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    previous = performance.now();
    if (entry?.isIntersecting && !calm.matches) frame = requestAnimationFrame(tick);
  }).observe(canvas);
  return repaint;
}
