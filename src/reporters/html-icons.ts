/** The few line icons of the HTML report, inlined once so the report stays a single file. */
const STROKES = {
  check: '<path d="M5 12.6l4.2 4.2L19 7"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  chevron: '<path d="M9.5 6l6 6-6 6"/>',
  warning: '<path d="M12 5v9M12 18v.5"/>',
} as const;

export type IconName = keyof typeof STROKES;

export const ICON_SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(
  STROKES,
)
  .map(([name, paths]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${paths}</symbol>`)
  .join("")}</svg>`;

/** Decorative icon; the text next to it carries the meaning. */
export function icon(name: IconName, className = "icon"): string {
  return `<svg class="${className}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}
