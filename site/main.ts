import { byId, el } from "./dom.js";
import { startChart } from "./chart.js";
import { crumble } from "./crumble.js";
import { decodeTitles } from "./decode.js";
import { type Language, STRINGS, type Strings } from "./i18n.js";
import { LuckLab } from "./luck.js";
import { Playground } from "./playground.js";
import { startGround, startMoon, startPlanet } from "./scenery.js";
import { startSky } from "./sky.js";
import { Steps } from "./steps.js";

const root = document.documentElement;

function remembered(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private windows can refuse storage; the choice then lasts for this visit.
  }
}

function initialLanguage(): Language {
  const saved = remembered("language");
  if (saved === "en" || saved === "pt") return saved;
  return navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

let language = initialLanguage();
let dark =
  (remembered("theme") ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";

function applyLanguage(strings: Strings): void {
  root.lang = language === "pt" ? "pt-BR" : "en";
  for (const node of document.querySelectorAll<HTMLElement>("[data-t]")) {
    const text = strings[node.dataset["t"] as keyof Strings];
    if (typeof text === "string") node.textContent = text;
  }
  document.title = `agent-eval-ci: ${strings.title}`;
  const toggle = byId("language");
  toggle.textContent = language === "pt" ? "EN" : "PT";
  toggle.ariaLabel = language === "pt" ? "English" : "Português";
  toggle.lang = language === "pt" ? "en" : "pt-BR";
}

function applyTheme(): void {
  root.dataset["theme"] = dark ? "dark" : "light";
  document
    .querySelector("meta[name=theme-color]")
    ?.setAttribute("content", getComputedStyle(root).getPropertyValue("--paper"));
  const strings = STRINGS[language];
  byId("theme").textContent = dark ? strings.light : strings.dark;
}

applyLanguage(STRINGS[language]);
applyTheme();

startChart(byId<HTMLCanvasElement>("chart"));
startMoon(byId<HTMLCanvasElement>("moon"));
startPlanet(byId<HTMLCanvasElement>("planet"));
startSky(byId<HTMLCanvasElement>("sky"), [byId("moon"), byId("planet")]);
startGround(byId<HTMLCanvasElement>("ground"));
/** The strokes of a diagram rise one after the other when it comes into view. */
const rising = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      rising.unobserve(target);
      target.classList.add("risen");
    }
  },
  { threshold: 1 },
);
for (const row of document.querySelectorAll<HTMLElement>("[data-runs]")) {
  const runs = [...(row.dataset["runs"] ?? "")];
  row.append(...runs.map((run) => el("i", { class: run === "1" ? "cell pass" : "cell fail" })));
  rising.observe(row);
}
for (const button of document.querySelectorAll<HTMLElement>(".button")) crumble(button);
decodeTitles(document.querySelectorAll<HTMLElement>("h1 span, h2"));
const playground = new Playground(STRINGS[language]);
const lab = new LuckLab(STRINGS[language]);
const steps = new Steps(STRINGS[language]);

/** Cross-fades the page between two states where the browser can, and just switches elsewhere. */
function fade(change: () => void): void {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still || !("startViewTransition" in document)) change();
  else document.startViewTransition(change);
}

byId("language").addEventListener("click", () => {
  language = language === "pt" ? "en" : "pt";
  remember("language", language);
  fade(() => {
    applyLanguage(STRINGS[language]);
    applyTheme();
    for (const part of [playground, lab, steps]) part.translate(STRINGS[language]);
  });
});

byId("theme").addEventListener("click", () => {
  dark = !dark;
  remember("theme", dark ? "dark" : "light");
  fade(applyTheme);
});
