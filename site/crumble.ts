import { RAMP, random, smooth } from "./ascii.js";

const CELL = { width: 7.2, height: 12 };
/** Pixels per second the grains drift. */
const CALM = 9;
const BLOWN = 42;

/** Lets the right end of a button drift away as sand: grains slide along and wear down one by one. */
export function crumble(button: HTMLElement): void {
  const canvas = document.createElement("canvas");
  canvas.ariaHidden = "true";
  button.append(canvas);
  const context = canvas.getContext("2d");
  if (!context) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let color = "";
  let drift = 0;
  let speed = CALM;
  let last = 0;
  let frame = 0;

  const paint = (): void => {
    const { clientWidth: width, clientHeight: height } = canvas;
    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    const moved = Math.floor(drift / CELL.width);
    for (let column = -1; column * CELL.width < width; column++) {
      const x = column * CELL.width + (drift % CELL.width);
      const across = x / width;
      context.globalAlpha =
        smooth((across - 0.05) / 0.4) * (1 - smooth((across - 0.65) / 0.35)) * 0.95;
      for (let row = 0; row * CELL.height < height; row++) {
        const grain = random((column - moved) * 7.3 + row * 31.7) - 0.5;
        const level = Math.round((1 - across) * 11 + grain * 3.5);
        const glyph = RAMP[Math.min(RAMP.length - 1, Math.max(0, level))] as string;
        context.fillText(glyph, x, (row + 0.5) * CELL.height);
      }
    }
  };

  const resize = (): void => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const style = getComputedStyle(canvas);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.scale(ratio, ratio);
    context.font = `600 12px ${style.fontFamily}`;
    context.textBaseline = "middle";
    color = style.color;
    paint();
  };

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const target = button.matches(":hover, :focus-visible, [inert] *") ? BLOWN : CALM;
    speed += (target - speed) * Math.min(1, seconds * 5);
    drift += speed * seconds;
    paint();
  };

  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(resize).observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  void document.fonts.load('600 12px "JetBrains Mono"').then(resize);
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting && !still.matches) frame = requestAnimationFrame(tick);
  }).observe(button);
}
