import { describe, expect, it, vi } from "vitest";
import { BudgetExceededError, CostBudget } from "./budget.js";
import { parseSuite } from "./config.js";
import { runSuite } from "./runner.js";
import type { AgentResponse, Judge, Target } from "./types.js";

function suite(yaml: string) {
  return parseSuite(`target: { module: ./unused.js }\n${yaml}`, "evals/refunds.yaml");
}

const twoScenarios = suite(`
runs: 4
concurrency: 2
scenarios:
  - name: small refund is approved
    input: { amount: 10 }
    expect:
      - tool_called: { name: approve_refund }
  - name: large refund is escalated
    critical: true
    runs: 2
    input: { amount: 5000 }
    expect:
      - tool_called: { name: escalate }
`);

function targetFrom(
  handler: (input: unknown, signal: AbortSignal) => Promise<AgentResponse> | AgentResponse,
): Target {
  return { description: "fake", invoke: async (input, signal) => handler(input, signal) };
}

const refundAgent = targetFrom((input) => {
  const { amount } = input as { amount: number };
  return {
    output: "done",
    toolCalls: [{ name: amount > 1000 ? "escalate" : "approve_refund" }],
    usage: { costUsd: 0.01 },
  };
});

describe("runSuite", () => {
  it("runs every scenario and summarizes passes, cost and latency", async () => {
    const results = await runSuite(twoScenarios, { target: refundAgent });

    expect(results.map((result) => [result.key, result.passes, result.runs.length])).toEqual([
      ["refunds/small refund is approved", 4, 4],
      ["refunds/large refund is escalated", 2, 2],
    ]);
    expect(results[1]?.critical).toBe(true);
    expect(results[0]?.costUsd).toBeCloseTo(0.04);
    expect(results[0]?.meanLatencyMs).toBeGreaterThanOrEqual(0);
    expect(results[0]?.runs.map((run) => run.index)).toEqual([0, 1, 2, 3]);
  });

  it("lets the caller override the default run count but not a scenario's own", async () => {
    const results = await runSuite(twoScenarios, { target: refundAgent, runs: 1 });
    expect(results.map((result) => result.runs.length)).toEqual([1, 2]);
  });

  it("turns agent errors into failed runs instead of aborting", async () => {
    let calls = 0;
    const flaky = targetFrom(() => {
      calls++;
      if (calls % 2 === 0) throw new Error("upstream 503");
      return { output: "ok", toolCalls: [{ name: "approve_refund" }] };
    });
    const [result] = await runSuite(twoScenarios, { target: flaky, concurrency: 1 });

    expect(result?.passes).toBe(2);
    const failed = result?.runs.find((run) => !run.passed);
    expect(failed?.trace.error).toBe("upstream 503");
    expect(failed?.checks).toEqual([{ label: "agent", passed: false, detail: "upstream 503" }]);
  });

  it("records non-Error throws as text", async () => {
    const [result] = await runSuite(twoScenarios, {
      target: targetFrom(() => Promise.reject("plain string")),
      runs: 1,
    });
    expect(result?.runs[0]?.trace.error).toBe("plain string");
  });

  it("times out agents that ignore the abort signal", async () => {
    const slow = suite(`
timeout_ms: 20
runs: 1
scenarios:
  - name: hangs
    input: {}
    expect: [{ output_contains: x }]
`);
    let aborted = false;
    const hanging = targetFrom((_, signal) => {
      signal.addEventListener("abort", () => (aborted = true));
      return new Promise<never>(() => undefined);
    });
    const [result] = await runSuite(slow, { target: hanging });

    expect(result?.runs[0]?.trace.error).toBe("timed out after 20 ms");
    expect(aborted).toBe(true);
  });

  it("never exceeds the concurrency limit", async () => {
    let active = 0;
    let peak = 0;
    const tracked = targetFrom(async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 2));
      active--;
      return { output: "", toolCalls: [{ name: "approve_refund" }] };
    });
    await runSuite(twoScenarios, { target: tracked, concurrency: 3, runs: 10 });
    expect(peak).toBe(3);
  });

  it("reports progress after each run", async () => {
    const onProgress = vi.fn();
    await runSuite(twoScenarios, { target: refundAgent, runs: 1, onProgress });

    expect(onProgress).toHaveBeenCalledTimes(3);
    expect(onProgress).toHaveBeenLastCalledWith(
      expect.objectContaining({ suite: "refunds", completed: 3, total: 3, passed: true }),
    );
  });

  it("hands the judge to the checks", async () => {
    const judged = suite(`
runs: 1
scenarios:
  - name: polite
    input: {}
    expect: [{ judge: "Is polite." }]
`);
    const judge: Judge = {
      description: "fake",
      grade: vi.fn(async () => ({ pass: true, reason: "yes" })),
    };
    const [result] = await runSuite(judged, { target: refundAgent, judge });
    expect(result?.passes).toBe(1);
    expect(judge.grade).toHaveBeenCalledOnce();
  });

  describe("budget", () => {
    it("stops scheduling once spent and reports partial results", async () => {
      const attempt = runSuite(twoScenarios, {
        target: refundAgent,
        concurrency: 1,
        budgetUsd: 0.025,
      });
      const error = await attempt.catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(BudgetExceededError);
      const exceeded = error as BudgetExceededError;
      expect(exceeded.spentUsd).toBeCloseTo(0.03);
      expect(exceeded.limitUsd).toBe(0.025);
      expect(exceeded.message).toBe("spent $0.03 of a $0.025 budget, stopped early");
      expect(exceeded.results).toHaveLength(1);
      expect(exceeded.results[0]?.runs).toHaveLength(3);
    });

    it("is shared between suites when the same instance is passed", async () => {
      const budget = new CostBudget(0.06);
      await runSuite(twoScenarios, { target: refundAgent, budget });
      await expect(runSuite(twoScenarios, { target: refundAgent, budget })).rejects.toBeInstanceOf(
        BudgetExceededError,
      );
    });

    it("does not complain when the last run lands exactly on the limit", async () => {
      await expect(
        runSuite(twoScenarios, { target: refundAgent, budgetUsd: 0.06 }),
      ).resolves.toHaveLength(2);
    });

    it("ignores runs that report no cost", async () => {
      const free = targetFrom(() => ({ output: "", toolCalls: [{ name: "approve_refund" }] }));
      await expect(runSuite(twoScenarios, { target: free, budgetUsd: 0 })).rejects.toBeInstanceOf(
        BudgetExceededError,
      );
      const budget = new CostBudget(1);
      await runSuite(twoScenarios, { target: free, budget });
      expect(budget.spentUsd).toBe(0);
    });

    it.each([-1, Number.NaN, Infinity])("rejects a limit of %d", (limit) => {
      expect(() => new CostBudget(limit)).toThrow(RangeError);
    });
  });
});
