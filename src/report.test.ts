import { describe, expect, it } from "vitest";
import { updateBaseline } from "./baseline.js";
import { buildReport, compareScenario } from "./report.js";
import { scenarioResult } from "./testing/results.js";

describe("compareScenario", () => {
  it("passes when the rate holds", () => {
    const report = compareScenario(scenarioResult({ passes: 10, runs: 10 }), {
      passes: 10,
      runs: 10,
    });
    expect(report).toMatchObject({ status: "passed", blocking: false });
    expect(report.interval.lower).toBeCloseTo(0.722, 3);
  });

  it("blocks a significant drop", () => {
    const report = compareScenario(scenarioResult({ passes: 4, runs: 10 }), {
      passes: 10,
      runs: 10,
    });
    expect(report).toMatchObject({ status: "regressed", blocking: true });
    expect(report.reason).toMatch(/pass rate fell 60 points/);
  });

  it("ignores noise", () => {
    const report = compareScenario(scenarioResult({ passes: 9, runs: 10 }), {
      passes: 10,
      runs: 10,
    });
    expect(report).toMatchObject({ status: "passed", blocking: false });
  });

  it("honours a custom policy", () => {
    const report = compareScenario(
      scenarioResult({ passes: 9, runs: 10 }),
      { passes: 10, runs: 10 },
      { minDrop: 0.01, alpha: 0.5 },
    );
    expect(report.blocking).toBe(true);
  });

  it("blocks any failure of a critical scenario, with or without a baseline", () => {
    const failing = scenarioResult({ passes: 19, runs: 20, critical: true });
    expect(compareScenario(failing, { passes: 20, runs: 20 })).toMatchObject({
      status: "critical-failure",
      blocking: true,
    });
    expect(compareScenario(failing, undefined)).toMatchObject({
      status: "critical-failure",
      blocking: true,
      reason: "critical scenario failed 1/20 runs",
    });
  });

  it("reports new scenarios without a verdict", () => {
    const report = compareScenario(scenarioResult({ passes: 1, runs: 10 }), undefined);
    expect(report).toMatchObject({ status: "new", blocking: false, reason: "no baseline yet" });
    expect(report.verdict).toBeUndefined();
    expect(
      compareScenario(scenarioResult({ passes: 3, runs: 3, critical: true }), undefined).status,
    ).toBe("new");
  });
});

describe("buildReport", () => {
  const results = [
    scenarioResult({ passes: 10, runs: 10, costPerRun: 0.01 }),
    scenarioResult({ name: "escalation", passes: 2, runs: 10 }),
    scenarioResult({ name: "skipped", passes: 0, runs: 0 }),
  ];
  const baseline = updateBaseline(
    undefined,
    [
      scenarioResult({ passes: 10, runs: 10 }),
      scenarioResult({ name: "escalation", passes: 10, runs: 10 }),
    ],
    { refunds: "gemini gemini-3.5-flash-lite (prompt v1)" },
  );

  it("sums totals and flags the run as blocking", () => {
    const report = buildReport(results, baseline, {
      durationMs: 1234,
      now: new Date("2026-12-20T00:00:00Z"),
      budget: { spentUsd: 0.11, limitUsd: 1, exceeded: false },
    });
    expect(report.scenarios).toHaveLength(2);
    expect(report.blocking).toBe(true);
    expect(report.totals).toEqual({
      runs: 20,
      passes: 12,
      costUsd: expect.closeTo(0.11, 5),
      inputTokens: 20_000,
      outputTokens: 4_000,
    });
    expect(report.durationMs).toBe(1234);
    expect(report.generatedAt).toBe("2026-12-20T00:00:00.000Z");
    expect(report.budget?.exceeded).toBe(false);
  });

  it("warns when the judge changed since the baseline", () => {
    const report = buildReport(results, baseline, {
      judges: { refunds: "anthropic claude-haiku-5-5 (prompt v1)", other: "x" },
    });
    expect(report.warnings).toEqual([
      expect.stringContaining(
        'judge for "refunds" changed from "gemini gemini-3.5-flash-lite (prompt v1)"',
      ),
    ]);
    expect(buildReport(results, undefined, { judges: { refunds: "x" } }).warnings).toEqual([]);
  });

  it("handles usage without token counts", () => {
    const bare = scenarioResult({ passes: 1, runs: 1 });
    for (const run of bare.runs) run.trace.usage = {};
    expect(buildReport([bare], undefined).totals.inputTokens).toBe(0);
  });
});
