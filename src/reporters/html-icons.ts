/**
 * Ink doodles for the HTML report: the agent-eval-ci mark, a small line icon set,
 * the title underline, the verdict frame and two verdict illustrations.
 *
 * Every path here is original, drawn for this project in a loose pen style and
 * released under the project's MIT license. Nothing is copied from another icon
 * set or brand. Everything is inlined so the report stays a single file.
 */
const PATHS = {
  check: '<path d="M4.6 12.9c1.6 1.2 3 2.6 4.2 4.5C11.5 12 15 7.7 19.5 4.9"/>',
  x: '<path d="M6.1 5.7c3.8 4.1 7.9 8.5 12.2 12.8"/><path d="M18.1 5.3C14 9.4 9.8 13.8 5.8 18.5"/>',
  chevron: '<path d="M9.3 6.2c2.1 1.8 4.1 3.8 5.8 6-1.8 2-3.8 4-6 5.7"/>',
  spark:
    '<path d="M12 4.2c.6 3.4 1.6 5.6 4.4 7.1-2.8 1.3-3.8 3.6-4.4 7.2-.7-3.5-1.7-5.8-4.5-7.2 2.8-1.4 3.8-3.6 4.5-7.1z"/>',
  list: '<path d="M4 6.7h.1M4 12.1h.1M4.1 17.6h.1"/><path d="M8.2 6.8c3.8-.4 7.6-.3 11.6.1"/><path d="M8 12.2c4-.3 7.9 0 11.8-.2"/><path d="M8.3 17.7c3.7.2 7.4.1 11.2-.3"/>',
  runs: '<path d="M3.6 7.3c.6.5 1.1 1.1 1.7 1.7 1.1-1.3 2.2-2.6 3.4-3.8"/><path d="M3.6 16.5c.6.6 1.2 1.2 1.7 1.8 1.1-1.3 2.2-2.6 3.4-3.9"/><path d="M12 7.4c2.6-.3 5.3-.2 8 .1"/><path d="M12 16.8c2.7.2 5.3 0 8-.2"/>',
  cost: '<path d="M12 3.4c4.9-.2 8.7 3.7 8.6 8.7-.1 4.9-3.9 8.5-8.8 8.5-4.8-.1-8.4-3.9-8.3-8.8.1-4.6 3.8-8.3 8.5-8.4z"/><path d="M14.7 9c-.6-1-1.7-1.5-2.9-1.4-1.5.1-2.5 1-2.4 2.1.1 1.3 1.4 1.6 2.7 1.8 1.4.2 2.8.7 2.8 2.1 0 1.2-1.2 2-2.7 2-1.3 0-2.4-.6-3-1.6"/><path d="M12 5.9v1.5M12.1 16.7v1.4"/>',
  tokens:
    '<path d="M4.2 9.3c5.2-.4 10.4-.3 15.6.1"/><path d="M4 15c5.3.2 10.5.1 15.7-.3"/><path d="M10.2 3.8c-.8 5.5-1.5 10.9-2 16.4"/><path d="M16.2 3.6c-.6 5.6-1.4 11-2.1 16.5"/>',
  timer:
    '<path d="M12 5.6c4.3 0 7.6 3.4 7.5 7.6-.1 4.1-3.4 7.3-7.6 7.2-4.1-.1-7.3-3.4-7.2-7.6.1-4 3.3-7.2 7.3-7.2z"/><path d="M12.1 13.3c.9-1 1.9-2 3-2.9"/><path d="M9.8 2.9c1.5-.2 3-.2 4.5 0"/>',
  note: '<path d="M12 3.9c-2.9 5-5.6 10.1-8.3 15.4 5.5.4 11 .4 16.6-.1C17.6 14 14.9 8.9 12 3.9z"/><path d="M12 9.7c.1 1.5.1 3 0 4.5"/><path d="M12 17h.1"/>',
} as const;

export type IconName = keyof typeof PATHS;

/** One `<symbol>` per icon, emitted once at the top of the body. */
export const ICON_SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(
  PATHS,
)
  .map(([name, paths]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${paths}</symbol>`)
  .join("")}</svg>`;

/** Decorative icon; the text next to it carries the meaning. */
export function icon(name: IconName, className = "icon"): string {
  return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

/** Inline copy of an icon whose strokes draw themselves on once (see `.draw` in the stylesheet). */
export function drawnIcon(name: IconName, className = "icon draw"): string {
  const paths = PATHS[name].replaceAll("<path ", '<path pathLength="1" ');
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

/** The agent-eval-ci mark: a little flask, smiling, drawn in one sitting. */
export const MARK = `<svg class="mark" viewBox="0 0 48 48" aria-hidden="true"><path class="liquid" d="M13.6 27.4c3-.9 5.9-.4 8.8.4 3.4.9 7.1 1.2 10.7-.2 1.4 2.4 2.9 4.8 4.3 7.2 1.5 2.6 0 5.6-3 5.8-7.2.4-14.6.5-21.8.1-3.1-.2-4.8-3.1-3.4-5.8 1.3-2.5 2.8-4.9 4.4-7.5z"/><g class="ink"><path d="M18.6 6.6c3.6-.5 7.4-.4 11 .2"/><path d="M20.4 7.2c.2 3.6.1 7.2-.2 10.8-3.4 5.6-7 11.2-10.1 17-1.4 2.7.3 5.6 3.4 5.8 7.2.4 14.6.3 21.8-.1 3-.2 4.5-3.2 3-5.8-3.2-5.6-6.6-11.3-10-16.8-.4-3.6-.5-7.2-.4-10.9"/><path d="M13.6 27.4c3-.9 5.9-.4 8.8.4 3.4.9 7.1 1.2 10.7-.2"/><path d="M19.7 32.3v.5M28.3 32.1v.5"/><path d="M20 35.4c2.4 2 5.8 2.1 8.3-.1"/><path d="M33.6 13.2c.9-.1 1.6.6 1.5 1.5-.1.8-.8 1.4-1.6 1.3-.8-.1-1.3-.8-1.2-1.6.1-.7.6-1.2 1.3-1.2z"/><path d="M37.4 7.4c.5 0 .9.4.9.9 0 .5-.4.8-.9.8s-.8-.4-.8-.9c0-.4.4-.8.8-.8z"/></g></svg>`;

/** Wobbly pen line under the title; stretches with the title, keeps its stroke width. */
export const SQUIGGLE = `<svg class="squiggle" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 8.6C40 4.2 80 9.6 120 6.8s90-3.9 130-1.5c18 1.1 34 2.4 46 3.6"/></svg>`;

/** Slightly crooked box outline drawn behind the verdict. */
export const FRAME = `<svg class="frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M1.2 3Q50 .6 98.8 2.4Q99.1 50 98.6 97.4Q50 99.6 1.4 97.8Q.9 50 1.2 3z"/></svg>`;

const HEAD =
  '<path class="face" d="M44 20c11-.6 19 7.4 18.6 18-.4 10-8.6 17.6-18.8 17.2C34 54.8 26.4 47 26.8 37c.4-9.6 7.6-16.4 17.2-17z"/><path class="hair" d="M28.6 31c2.2-7.4 9.4-12 17.4-11.2 7 .7 12.6 5.6 14.4 11.6-4-2.6-8.4-3.4-12.8-2.4-5.6 1.4-11.8 2.6-19 2z"/><path class="ink" d="M27.6 84c.4-11 7.2-19.2 16.8-19.6 9.8-.4 17.2 7.4 18 19.4"/>';

const DOODLES = {
  happy: `<path class="blob" d="M50 9c19-2 36 13 35 33-1 19-16 35-36 35-18 0-35-14-35-33S30 11 50 9z"/>${HEAD}<g class="ink"><path d="M44 20c11-.6 19 7.4 18.6 18-.4 10-8.6 17.6-18.8 17.2C34 54.8 26.4 47 26.8 37c.4-9.6 7.6-16.4 17.2-17z"/><path d="M36.8 38.2c1.2-1.7 3.2-1.7 4.4 0M47.8 38c1.2-1.7 3.2-1.7 4.4 0"/><path d="M38.4 44.4c2.8 3.4 8.4 3.6 11.4.2"/><path d="M60 70.6c2.6-3.6 4.4-7.4 5.6-11.6"/><path d="M62.2 58.8c-.4-3 1.2-5.4 4-6 2.8-.6 5 1 5.4 3.6.4 2.8-1.4 5.2-4.2 5.8-2.6.4-4.8-1-5.2-3.4z"/><path d="M66.6 52.8c-.6-2.8 0-5.4 1.4-7.4 1.2-1.6 3.2-.8 3 1.2-.2 2-.8 3.8-1.6 5.6"/><path d="M76.4 30.6l2.6-3.4M80.8 38.4l4.2-.6M71.8 25.2l.2-4.2"/></g>`,
  worried: `<path class="blob" d="M50 9c19-2 36 13 35 33-1 19-16 35-36 35-18 0-35-14-35-33S30 11 50 9z"/>${HEAD}<g class="ink"><path d="M44 20c11-.6 19 7.4 18.6 18-.4 10-8.6 17.6-18.8 17.2C34 54.8 26.4 47 26.8 37c.4-9.6 7.6-16.4 17.2-17z"/><path class="dot" d="M38.8 39.2v.4M49.6 39v.4"/><path d="M35.6 35c1.8-1.4 3.8-1.8 5.8-1.4M47.2 33.6c2-.4 4 0 5.8 1.4"/><path d="M38.2 47c1.4-1.4 2.8-1.4 4.2 0s2.8 1.4 4.2 0 2.8-1.4 4.2 0"/><path d="M74.4 48.6c-.2 11.4-.2 22.4.2 33.8"/><path d="M60.2 72c3.6-1.8 7.4-3.4 11.2-4.4"/></g><path class="sign" d="M69.6 25.6l9.4-.4 6.8 6.8-.2 9.6-6.8 6.6-9.4-.2-6.8-6.8.2-9.4z"/><path class="bar" d="M69.6 36.8c3.2-.3 6.6-.2 10 .1"/><path class="drop" transform="translate(-33 10)" d="M57.4 18.6c1.6 2.2 2.4 3.8 2.2 5.2-.2 1.4-1.4 2.2-2.6 2-1.2-.2-2-1.4-1.8-2.8.2-1.2 1-2.6 2.2-4.4z"/><path class="fist" d="M72.2 64.6c1.8-.6 3.6.2 4 1.8.4 1.6-.6 3.2-2.2 3.6-1.6.4-3.2-.6-3.6-2.2-.2-1.4.4-2.8 1.8-3.2z"/>`,
} as const;

/** The doodle beside the verdict: a thumbs-up when nothing blocks, a stop sign when something does. */
export function doodle(kind: keyof typeof DOODLES): string {
  return `<svg class="doodle ${kind}" viewBox="0 0 96 96" aria-hidden="true">${DOODLES[kind]}</svg>`;
}
