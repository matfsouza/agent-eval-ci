import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parseBaseline, readBaseline, updateBaseline, writeBaseline } from "./baseline.js";
import { ConfigError } from "./config.js";
import { scenarioResult } from "./testing/results.js";

const now = new Date("2026-12-20T12:00:00.000Z");

async function tempFile(name: string): Promise<string> {
  return path.join(await mkdtemp(path.join(tmpdir(), "agent-eval-baseline-")), name);
}

describe("updateBaseline", () => {
  it("records pass counts keyed by suite and scenario", () => {
    const baseline = updateBaseline(
      undefined,
      [scenarioResult({ passes: 9, runs: 10 }), scenarioResult({ name: "b", passes: 2, runs: 2 })],
      { refunds: "gemini gemini-3.5-flash-lite (prompt v1)" },
      now,
    );
    expect(baseline).toEqual({
      version: 1,
      createdAt: "2026-12-20T12:00:00.000Z",
      judges: { refunds: "gemini gemini-3.5-flash-lite (prompt v1)" },
      scenarios: {
        "refunds/b": { passes: 2, runs: 2 },
        "refunds/small refund is approved": { passes: 9, runs: 10 },
      },
    });
  });

  it("replaces suites that ran and keeps the others", () => {
    const previous = updateBaseline(
      undefined,
      [
        scenarioResult({ name: "deleted", passes: 1, runs: 1 }),
        scenarioResult({ suite: "fraud", name: "x", passes: 5, runs: 5 }),
      ],
      { refunds: "old", fraud: "fraud judge" },
      now,
    );
    const next = updateBaseline(previous, [scenarioResult({ passes: 3, runs: 4 })], {}, now);
    expect(Object.keys(next.scenarios)).toEqual(["fraud/x", "refunds/small refund is approved"]);
    expect(next.judges).toEqual({ fraud: "fraud judge" });
  });

  it("skips scenarios that never ran", () => {
    const baseline = updateBaseline(undefined, [scenarioResult({ passes: 0, runs: 0 })], {}, now);
    expect(baseline.scenarios).toEqual({});
  });
});

describe("parseBaseline", () => {
  const valid = JSON.stringify({
    version: 1,
    createdAt: now.toISOString(),
    scenarios: { "a/b": { passes: 1, runs: 2 } },
  });

  it("defaults the judges map for older files", () => {
    expect(parseBaseline(valid, "b.json").judges).toEqual({});
  });

  it.each([
    ["not JSON", "{", /not valid JSON/],
    ["another version", valid.replace('"version":1', '"version":2'), /invalid baseline/],
    [
      "more passes than runs",
      valid.replace('"passes":1', '"passes":3'),
      /passes cannot exceed runs/,
    ],
    ["negative passes", valid.replace('"passes":1', '"passes":-1'), /invalid baseline/],
    [
      "unknown fields",
      valid.replace('"version":1', '"version":1,"extra":true'),
      /invalid baseline/,
    ],
    ["a bad date", valid.replace(now.toISOString(), "yesterday"), /invalid baseline/],
  ])("rejects %s", (_, source, message) => {
    expect(() => parseBaseline(source, "b.json")).toThrow(ConfigError);
    expect(() => parseBaseline(source, "b.json")).toThrow(message);
  });
});

describe("readBaseline and writeBaseline", () => {
  it("round-trips through disk, creating directories", async () => {
    const file = await tempFile("nested/dir/baseline.json");
    const baseline = updateBaseline(undefined, [scenarioResult({ passes: 1, runs: 1 })], {}, now);
    await writeBaseline(file, baseline);
    expect(await readBaseline(file)).toEqual(baseline);
    expect(await readFile(file, "utf8")).toMatch(/\n$/);
  });

  it("returns undefined when there is no baseline yet", async () => {
    await expect(readBaseline(await tempFile("missing.json"))).resolves.toBeUndefined();
  });

  it("reports unreadable paths and corrupt files", async () => {
    const dir = path.dirname(await tempFile("x"));
    await expect(readBaseline(dir)).rejects.toThrow(/cannot read baseline/);
    const corrupt = path.join(dir, "corrupt.json");
    await writeFile(corrupt, "[]");
    await expect(readBaseline(corrupt)).rejects.toThrow(/invalid baseline/);
  });
});
