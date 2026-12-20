// A custom judge. Real suites would usually use `judge: { provider: gemini }`;
// this one is a keyword check so the example needs no API key.

const RUDE = /\b(obviously|calm down|not our problem|whatever)\b/i;

export default function toneJudge({ rubric, trace }) {
  const text = String(trace.output);
  if (RUDE.test(text)) return { pass: false, reason: "reply contains dismissive wording" };
  if (/apolog|sorry/i.test(rubric) && !/sorry|apolog/i.test(text)) {
    return { pass: false, reason: "rubric asks for an apology and the reply has none" };
  }
  return { pass: true, reason: "reply is polite" };
}
