/**
 * Icons and artwork for the HTML report. The status glyphs (check, cross, chevron, spark,
 * clock) are plain strokes; everything else comes from the traced brand art in
 * `html-art.ts`. Everything is inlined so the report stays a single file.
 */
import { BLOCKED_ART, MARK_ART, PASS_ART, TRACED_ICONS } from "./html-art.js";

const STROKES = {
  check: '<path d="M5 12.6l4.2 4.2L19 7"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevron: '<path d="M9.5 6l6 6-6 6"/>',
  spark:
    '<path d="M12 4.5c.6 3.6 2 5.6 5.5 7.5-3.5 1.9-4.9 3.9-5.5 7.5-.6-3.6-2-5.6-5.5-7.5 3.5-1.9 4.9-3.9 5.5-7.5z"/>',
  clock: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 2M9.5 3h5"/>',
} as const;

type StrokeName = keyof typeof STROKES;
export type IconName = StrokeName | keyof typeof TRACED_ICONS;

const isStroke = (name: IconName): name is StrokeName => name in STROKES;

/** Traced icons are filled outlines; a thin stroke of the same colour keeps them legible at 16px. */
function tracedPath(name: keyof typeof TRACED_ICONS): string {
  return `<path fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width=".45" stroke-linejoin="round" d="${TRACED_ICONS[name]}"/>`;
}

function iconBody(name: IconName): string {
  return isStroke(name) ? STROKES[name] : tracedPath(name);
}

const ICON_NAMES = [...Object.keys(STROKES), ...Object.keys(TRACED_ICONS)] as IconName[];

/** One `<symbol>` per icon plus the mark, emitted once at the top of the body. */
export const ICON_SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${ICON_NAMES.map(
  (name) => `<symbol id="i-${name}" viewBox="0 0 24 24">${iconBody(name)}</symbol>`,
).join("")}<symbol id="i-mark" viewBox="0 0 48 48">${MARK_ART}</symbol></svg>`;

/** Decorative icon; the text next to it carries the meaning. */
export function icon(name: IconName, className = "icon"): string {
  return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

/** Inline copy of a stroke icon that draws itself on once (see `.draw` in the stylesheet). */
export function drawnIcon(name: IconName, className = "icon draw"): string {
  if (!isStroke(name)) return icon(name);
  const paths = STROKES[name].replaceAll("<path ", '<path pathLength="1" ');
  return `<svg class="${className}" viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
}

/** The agent-eval-ci mark: a smiling magnifier on a pastel blob that follows the verdict. */
export function mark(className = "mark"): string {
  return `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true"><use href="#i-mark"/></svg>`;
}

/** Pen line under the title; stretches with the title, keeps its stroke width. */
export const SQUIGGLE = `<svg class="squiggle" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M2 8.6C40 4.2 80 9.6 120 6.8s90-3.9 130-1.5c18 1.1 34 2.4 46 3.6"/></svg>`;

/** The picture beside the verdict: feet up when nothing blocks, a raised hand when something does. */
export function illustration(kind: "pass" | "blocked"): string {
  const art = kind === "pass" ? PASS_ART : BLOCKED_ART;
  return `<svg class="illo ${kind}" viewBox="${art.viewBox}" aria-hidden="true">${art.body}</svg>`;
}
