import path from "node:path";
import { describe, expect, it } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { ConfigError, loadSuite, parseSuite } from "./config.js";

const minimal = `
target: http://localhost:3000/agent
scenarios:
  - name: says hello
    input: { message: hi }
    expect:
      - output_contains: hello
`;

describe("parseSuite", () => {
  it("applies defaults and derives the suite name from the file", () => {
    const suite = parseSuite(minimal, "evals/greetings.yaml");
    expect(suite.name).toBe("greetings");
    expect(suite.runs).toBe(10);
    expect(suite.concurrency).toBe(4);
    expect(suite.timeout_ms).toBe(30_000);
    expect(suite.target).toEqual({ http: "http://localhost:3000/agent", headers: {} });
    expect(suite.scenarios[0]?.critical).toBe(false);
    expect(suite.baseDir).toBe(path.resolve("evals"));
  });

  it("accepts every expectation type", () => {
    const suite = parseSuite(
      `
name: all
target: { module: ./agent.js }
judge: { provider: gemini }
scenarios:
  - name: everything
    critical: true
    runs: 3
    input: {}
    expect:
      - tool_called: { name: block, args: { reason: fraud } }
      - tool_not_called: { name: pay }
      - output_contains: blocked
      - output_matches: "(?i)fraud"
      - field_equals: { path: total, value: 100, tolerance: 1 }
      - max_latency_ms: 2000
      - max_cost_usd: 0.01
      - judge: explains why
      - judge: { rubric: is polite }
`,
      "all.yaml",
    );
    expect(suite.scenarios[0]?.expect).toHaveLength(9);
    expect(suite.target).toEqual({ module: "./agent.js", export: "default" });
  });

  it.each([
    ["invalid YAML", "target: [", /invalid YAML/],
    ["missing scenarios", "target: http://x.dev", /invalid suite/],
    ["unknown expectation", minimal.replace("output_contains", "outputContains"), /invalid suite/],
    ["unknown top-level key", `${minimal}\nrnus: 5\n`, /invalid suite/],
    ["a slash in the suite name", `name: a/b\n${minimal}`, /cannot contain/],
    ["bad target", minimal.replace("http://localhost:3000/agent", "not a url"), /invalid suite/],
  ])("rejects %s", (_label, source, message) => {
    expect(() => parseSuite(source, "bad.yaml")).toThrow(ConfigError);
    expect(() => parseSuite(source, "bad.yaml")).toThrow(message);
  });

  it("rejects duplicate scenario names", () => {
    const source = `${minimal}
  - name: says hello
    input: {}
    expect:
      - output_contains: x
`;
    expect(() => parseSuite(source, "dup.yaml")).toThrow(/duplicate scenario name/);
  });
});

describe("loadSuite", () => {
  it("reads a suite file and resolves its directory", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "agent-eval-"));
    const file = path.join(dir, "smoke.yml");
    await writeFile(file, minimal);
    const suite = await loadSuite(file);
    expect(suite.name).toBe("smoke");
    expect(suite.baseDir).toBe(dir);
  });

  it("reports files it cannot read", async () => {
    await expect(loadSuite("does/not/exist.yaml")).rejects.toThrow(
      'cannot read suite file "does/not/exist.yaml"',
    );
  });
});
