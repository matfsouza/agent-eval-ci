/** Where the mouse or finger is, in CSS pixels, for everything on the page that reacts to it. */
export const pointer = { x: 0, y: 0, over: false };

const CONTROLS = "a, button, label, input, summary, pre, [role='tab']";
const taps: ((x: number, y: number) => void)[] = [];

/** Calls back for each click or tap on an empty part of the page. */
export function onTap(callback: (x: number, y: number) => void): void {
  taps.push(callback);
}

function follow({ clientX, clientY }: PointerEvent): void {
  Object.assign(pointer, { x: clientX, y: clientY, over: true });
}

function leave(): void {
  pointer.over = false;
}

addEventListener("pointermove", follow, { passive: true });
addEventListener("pointerdown", follow, { passive: true });
addEventListener("pointerup", ({ pointerType }) => {
  if (pointerType !== "mouse") leave();
});
addEventListener("pointercancel", leave);
document.documentElement.addEventListener("pointerleave", leave);
addEventListener("click", ({ clientX, clientY, target, detail }) => {
  // Keyboard clicks have no position, and a control already has its own answer to a click.
  if (detail === 0 || !(target instanceof Element) || target.closest(CONTROLS)) return;
  for (const tap of taps) tap(clientX, clientY);
});
