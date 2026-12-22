const GLYPHS = "@%#*+=-:.~/\\_";
const STEP_MS = 34;
const STEPS = 16;

/** Settles a title out of random characters. Words keep their width, so nothing moves around it. */
function decode(title: HTMLElement): void {
  const text = title.textContent;
  const words = text.split(" ").map((word) => {
    const span = document.createElement("span");
    span.textContent = word;
    return span;
  });
  title.replaceChildren(...words.flatMap((word, index) => (index ? [" ", word] : [word])));
  const widths = words.map((word) => word.getBoundingClientRect().width);
  words.forEach((word, index) => {
    word.style.cssText = `display:inline-block;white-space:nowrap;width:${widths[index]}px`;
  });
  title.setAttribute("aria-label", text);

  let step = 0;
  const timer = setInterval(() => {
    // The language can change midway, which replaces the words.
    const replaced = words[0]?.parentNode !== title;
    if (replaced || ++step > STEPS) {
      clearInterval(timer);
      title.removeAttribute("aria-label");
      if (!replaced) title.textContent = text;
      return;
    }
    let position = 0;
    text.split(" ").forEach((word, index) => {
      (words[index] as HTMLElement).textContent = [...word]
        .map((letter) => {
          const settled = position++ / text.length < step / STEPS;
          return settled ? letter : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");
    });
  }, STEP_MS);
}

/** Decodes each title once, the first time it comes into view. */
export function decodeTitles(titles: Iterable<HTMLElement>): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        decode(target as HTMLElement);
      }
    },
    { threshold: 0.6 },
  );
  void document.fonts.ready.then(() => {
    for (const title of titles) observer.observe(title);
  });
}
