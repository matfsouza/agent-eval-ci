import { byId } from "./dom.js";
import type { Strings } from "./i18n.js";

const COPIED_MS = 1600;

/** The setup steps: a tab list with one code sample per step, and a copy button. */
export class Steps {
  readonly #tabs = [...document.querySelectorAll<HTMLButtonElement>("[role=tab]")];
  readonly #copy = byId<HTMLButtonElement>("copy");
  #strings: Strings;
  #timer = 0;

  constructor(strings: Strings) {
    this.#strings = strings;
    this.#tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => this.#select(index));
      tab.addEventListener("keydown", (event) => {
        const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
        if (!move) return;
        event.preventDefault();
        const next = (index + move + this.#tabs.length) % this.#tabs.length;
        this.#select(next);
        this.#tabs[next]?.focus();
      });
    });
    this.#copy.addEventListener("click", () => void this.#copyCode());
  }

  translate(strings: Strings): void {
    this.#strings = strings;
  }

  #select(selected: number): void {
    this.#tabs.forEach((tab, index) => {
      tab.ariaSelected = String(index === selected);
      tab.tabIndex = index === selected ? 0 : -1;
      this.#panel(tab).toggleAttribute("inert", index !== selected);
    });
  }

  #panel(tab: HTMLElement): HTMLElement {
    return byId(tab.getAttribute("aria-controls") ?? "");
  }

  async #copyCode(): Promise<void> {
    const tab = this.#tabs.find(({ ariaSelected }) => ariaSelected === "true");
    if (!tab) return;
    try {
      await navigator.clipboard.writeText(this.#panel(tab).textContent.trim());
    } catch {
      return;
    }
    this.#copy.textContent = this.#strings.copied;
    clearTimeout(this.#timer);
    this.#timer = window.setTimeout(() => {
      this.#copy.textContent = this.#strings.copy;
    }, COPIED_MS);
  }
}
