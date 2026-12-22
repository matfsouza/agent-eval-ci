/** The night behind the whole page: stars in layers, drifting dust and a shooting star now and then. */
import { noise, random, smooth, startAscii, type Tone } from "./ascii.js";
import { onTap, pointer } from "./pointer.js";

/** How much each layer of stars moves when the page scrolls, from far to near. */
const LAYERS = [0.05, 0.12, 0.24];
const CELLS_PER_STAR = 62;
const MOST_STARS = 1400;
const TWINKLE_MS = 5200;
/** Stars bend away from the pointer inside this radius, in pixels. */
const REACH = 150;
const PUSH = 38;
const COMET = { every: 9000, flight: 1200, tail: 26 };
const RIPPLE = { life: 1300, radius: 340, push: 26 };
const GRAIN_MS = 1100;

/** Whatever people read or press. Stars pass behind it, so no dot ever looks like an accent. */
const READABLE = `h1, h2, h3, h4, p, li, dt, dd, legend, output, pre, code, small, .figure, .verdict, .name, .rate, .tag, .cells,
  .ruler, .button, .brand, .quiet, .copy, .switch span, .sliders label, [role="tab"], figcaption span`;
const MARGIN = 6;
const MEASURE_MS = 250;

interface Spot {
  x: number;
  y: number;
  born: number;
}

/** Boxes around the text on screen, tight to the letters rather than to the column. */
function readable(): DOMRect[] {
  const range = document.createRange();
  return [...document.querySelectorAll(READABLE)]
    .filter((node) => !node.querySelector("p, h3, h4, li"))
    .map((node) => {
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      return text.width > 0 ? text : node.getBoundingClientRect();
    })
    .filter((box) => box.width > 0 && box.bottom > 0 && box.top < innerHeight);
}

/** `bodies` are the moon and planets: no star may shine through them. */
export function startSky(canvas: HTMLCanvasElement, bodies: HTMLElement[]): void {
  const comets: Spot[] = [];
  const ripples: Spot[] = [];
  const grains: Spot[] = [];
  const hand = { x: 0, y: 0, strength: 0 };
  const dropped = { x: 0, y: 0 };
  let painted = -1;
  let measured = 0;
  let text: DOMRect[] = [];
  let launched = 0;

  onTap((x, y) => {
    const spot = { x, y, born: performance.now() };
    comets.push(spot);
    ripples.push(spot);
  });

  const follow = (now: number): void => {
    hand.x += (pointer.x - hand.x) * 0.22;
    hand.y += (pointer.y - hand.y) * 0.22;
    if (hand.strength < 0.03) Object.assign(hand, { x: pointer.x, y: pointer.y });
    hand.strength += ((pointer.over ? 1 : 0) - hand.strength) * 0.09;
    if (!pointer.over || Math.hypot(pointer.x - dropped.x, pointer.y - dropped.y) < 26) return;
    Object.assign(dropped, { x: pointer.x, y: pointer.y });
    grains.push({ ...dropped, born: now });
  };

  const forget = (spots: Spot[], now: number, life: number): void => {
    while (spots[0] && now - spots[0].born > life) spots.shift();
  };

  startAscii(
    canvas,
    ({ columns, rows, cell, calm, put }, elapsed) => {
      const now = performance.now();
      const scrolled = calm ? 0 : scrollY;
      if (painted !== scrollY || now - measured > MEASURE_MS) {
        text = readable();
        measured = now;
      }
      painted = scrollY;
      if (!calm) follow(now);
      forget(comets, now, COMET.flight);
      forget(ripples, now, RIPPLE.life);
      forget(grains, now, GRAIN_MS);

      const covers = bodies.map((body) => {
        const box = body.getBoundingClientRect();
        const radius = box.height / 2;
        return { x: box.left + box.width / 2, y: box.top + radius, radius };
      });
      const plot = (x: number, y: number, glyph: string, tone: Tone): void => {
        if (covers.some((body) => Math.hypot(x - body.x, y - body.y) < body.radius + 5)) return;
        const behind = text.some(
          (box) =>
            x > box.left - MARGIN - cell.width &&
            x < box.right + MARGIN &&
            y > box.top - cell.height &&
            y < box.bottom,
        );
        if (behind) return;
        put(x / cell.width, y / cell.height, glyph, tone);
      };

      const height = rows * cell.height;
      const stars = Math.min(MOST_STARS, (columns * rows) / CELLS_PER_STAR);
      for (let star = 0; star < stars; star++) {
        const across = random(star * 3.1 + 1);
        let down = random(star * 7.7 + 2);
        // Half of them gather in a band that crosses the sky, like the Milky Way.
        if (star % 2) down = 0.95 - across * 0.75 + (down - 0.5) * (0.24 + noise(across * 5) * 0.1);
        const drift = scrolled * (LAYERS[star % LAYERS.length] as number);
        let x = Math.floor(across * columns) * cell.width;
        let y = (((Math.floor(down * rows) * cell.height - drift) % height) + height) % height;
        let light = Math.sin((elapsed / TWINKLE_MS + random(star + 9)) * Math.PI * 2);

        const away = Math.hypot(x - hand.x, y - hand.y) || 1;
        const near = smooth(1 - away / REACH) * hand.strength;
        light += near * 1.6;
        let push = near * PUSH;
        let from = hand as { x: number; y: number };
        for (const ripple of ripples) {
          const age = (now - ripple.born) / RIPPLE.life;
          const gap = Math.hypot(x - ripple.x, y - ripple.y) - smooth(age) * RIPPLE.radius;
          const wave = Math.exp(-((gap / 45) ** 2)) * (1 - age);
          light += wave * 1.6;
          if (wave * RIPPLE.push > push) {
            push = wave * RIPPLE.push;
            from = ripple;
          }
        }
        if (push > 0.5) {
          const distance = Math.hypot(x - from.x, y - from.y) || 1;
          x += ((x - from.x) / distance) * push;
          y += ((y - from.y) / distance) * push;
        }
        // The nearest layer is the brightest one.
        const calmTone = star % LAYERS.length === 2 ? "star" : "moon";
        const glyph = light > 0.93 ? "*" : light > 0.7 ? "+" : ".";
        plot(x, y, glyph, light > 1.25 ? "ink" : calmTone);
      }

      for (const { x, y, born } of grains) {
        const age = (now - born) / GRAIN_MS;
        const glyph = age < 0.25 ? "*" : age < 0.6 ? "+" : ".";
        plot(x + (random(born) - 0.5) * 30 * age, y + age * 26, glyph, "star");
      }

      if (calm) return;
      if (elapsed - launched > COMET.every) {
        launched = elapsed;
        const x = (0.1 + random(now) * 0.6) * columns * cell.width;
        comets.push({ x, y: random(now + 1) * height * 0.5, born: now });
      }
      for (const { x, y, born } of comets) {
        const along = (now - born) / COMET.flight;
        const reach = Math.min(560, columns * cell.width * 0.5);
        for (let tail = 0; tail < COMET.tail * (1 - along); tail++) {
          const back = tail * cell.width;
          const glyph = tail === 0 ? "*" : tail < 8 ? "=" : tail < 17 ? "-" : ".";
          if (along * reach < back) break;
          plot(
            x + along * reach - back,
            y + (along * reach - back) * 0.52,
            glyph,
            tail < 8 ? "ink" : "moon",
          );
        }
      }
    },
    {
      sparse: true,
      // Full speed only while something moves; twinkling is fine at the usual pace.
      hurry: () =>
        painted !== scrollY ||
        pointer.over !== hand.strength > 0.97 ||
        Math.hypot(pointer.x - hand.x, pointer.y - hand.y) > 1 ||
        comets.length + ripples.length + grains.length > 0,
    },
  );
}
