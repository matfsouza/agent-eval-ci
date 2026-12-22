import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { buildReport, loadSuite, readBaseline, renderHtml, runSuite } from "../dist/index.js";
import { respond } from "../examples/support-agent/agent.mjs";
import toneJudge from "../examples/support-agent/tone-judge.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const example = path.join(here, "../examples/support-agent");
const suite = await loadSuite(path.join(example, "evals.yaml"));
const baseline = await readBaseline(path.join(example, "baseline.json"));

/** The example suite, parsed and validated at build time so the page ships no YAML parser. */
function exampleSuite() {
  const id = "virtual:suite";
  return {
    name: "example-suite",
    resolveId: (source) => (source === id ? `\0${id}` : undefined),
    load(resolved) {
      if (resolved !== `\0${id}`) return undefined;
      const shipped = { ...suite, baseDir: "." };
      return `export const suite = ${JSON.stringify(shipped)};\nexport const baseline = ${JSON.stringify(baseline)};`;
    },
  };
}

/** Publishes the report the CLI writes for the broken agent, next to the page. */
function sampleReport() {
  return {
    name: "sample-report",
    apply: "build",
    async generateBundle() {
      const started = performance.now();
      const results = await runSuite(suite, {
        target: {
          description: "example",
          invoke: (input) => respond(input, { degraded: true }),
        },
        judge: {
          description: "tone judge",
          grade: async (request) => toneJudge(request),
        },
      });
      const report = buildReport(results, baseline, { durationMs: performance.now() - started });
      this.emitFile({ type: "asset", fileName: "report.html", source: renderHtml(report) });
    },
  };
}

export default defineConfig({
  root: here,
  base: "./",
  resolve: { alias: { "node:util": path.join(here, "node-util.ts") } },
  build: { outDir: "dist", emptyOutDir: true, assetsInlineLimit: 0 },
  plugins: [exampleSuite(), sampleReport()],
});
