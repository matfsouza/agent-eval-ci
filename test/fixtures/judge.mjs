export default function grade({ rubric, trace }) {
  const pass = String(trace.output).includes(rubric);
  return { pass, reason: pass ? "found it" : "missing" };
}

export const sloppy = () => ({ pass: "yes" });

export const notAFunction = {};
