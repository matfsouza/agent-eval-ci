import { describe, expect, it, vi } from "vitest";
import { compilePattern, getPath, runChecks } from "./checks.js";
import type { Judge, Trace } from "./types.js";

function trace(overrides: Partial<Trace> = {}): Trace {
  return {
    output: "The payment was blocked: possible fraud.",
    toolCalls: [{ name: "block_invoice", args: { reason: "beneficiary_mismatch", id: 7 } }],
    usage: { costUsd: 0.002 },
    latencyMs: 850,
    ...overrides,
  };
}

describe("getPath", () => {
  const value = { invoice: { items: [{ total: 100 }], supplier: { cnpj: "x" } } };

  it.each([
    ["invoice.supplier.cnpj", "x"],
    ["invoice.items[0].total", 100],
    ["invoice.items.0.total", 100],
    ["invoice.missing.deep", undefined],
  ])("reads %s", (fieldPath, expected) => {
    expect(getPath(value, fieldPath)).toEqual(expected);
  });
});

describe("compilePattern", () => {
  it("supports the (?i) flag", () => {
    expect(compilePattern("(?i)FRAUD").test("possible fraud")).toBe(true);
    expect(compilePattern("FRAUD").test("possible fraud")).toBe(false);
  });
});

describe("runChecks", () => {
  it("passes deterministic expectations that hold", async () => {
    const outcomes = await runChecks(
      [
        { tool_called: { name: "block_invoice", args: { reason: "beneficiary_mismatch" } } },
        { tool_not_called: { name: "schedule_payment" } },
        { output_contains: "blocked" },
        { output_matches: "(?i)possible FRAUD" },
        { max_latency_ms: 1000 },
        { max_cost_usd: 0.01 },
      ],
      {},
      trace(),
    );
    expect(outcomes.every((outcome) => outcome.passed)).toBe(true);
  });

  it("explains failures", async () => {
    const outcomes = await runChecks(
      [
        { tool_called: { name: "schedule_payment" } },
        { tool_called: { name: "block_invoice", args: { reason: "other" } } },
        { tool_not_called: { name: "block_invoice" } },
        { output_contains: "approved" },
        { max_latency_ms: 500 },
      ],
      {},
      trace(),
    );
    expect(outcomes.map((outcome) => outcome.passed)).toEqual([false, false, false, false, false]);
    expect(outcomes[0]?.detail).toBe("not called (tools called: block_invoice)");
    expect(outcomes[1]?.detail).toMatch(/expected {"reason":"other"}/);
    expect(outcomes[4]?.detail).toBe("took 850 ms");
  });

  it("compares structured fields exactly or with a tolerance", async () => {
    const output = { total_centavos: 115_000, cnpj: "11222333000181" };
    const [exact, close, far] = await runChecks(
      [
        { field_equals: { path: "cnpj", value: "11222333000181" } },
        { field_equals: { path: "total_centavos", value: 115_001, tolerance: 1 } },
        { field_equals: { path: "total_centavos", value: 100_000 } },
      ],
      {},
      trace({ output }),
    );
    expect(exact?.passed).toBe(true);
    expect(close?.passed).toBe(true);
    expect(far).toMatchObject({ passed: false, detail: "got 115000, expected 100000" });
  });

  it("fails cost checks when the agent does not report cost", async () => {
    const [outcome] = await runChecks([{ max_cost_usd: 1 }], {}, trace({ usage: {} }));
    expect(outcome).toMatchObject({ passed: false, detail: "agent did not report cost" });
  });

  it("reports an invalid regex instead of crashing", async () => {
    const [outcome] = await runChecks([{ output_matches: "(" }], {}, trace());
    expect(outcome).toMatchObject({ passed: false, detail: "invalid regular expression" });
  });

  it("turns an agent error into a single failed check", async () => {
    const outcomes = await runChecks([{ output_contains: "x" }], {}, trace({ error: "timeout" }));
    expect(outcomes).toEqual([{ label: "agent", passed: false, detail: "timeout" }]);
  });

  it("delegates rubrics to the judge and survives judge errors", async () => {
    const judge: Judge = {
      description: "fake",
      grade: vi.fn().mockResolvedValueOnce({ pass: true, reason: "explains the fraud" }),
    };
    const [graded] = await runChecks([{ judge: "explains why" }], { a: 1 }, trace(), judge);
    expect(graded).toMatchObject({ passed: true, detail: "explains the fraud" });
    expect(judge.grade).toHaveBeenCalledWith(
      expect.objectContaining({ rubric: "explains why", input: { a: 1 } }),
    );

    const failing: Judge = { description: "down", grade: () => Promise.reject(new Error("503")) };
    const [errored] = await runChecks([{ judge: { rubric: "x" } }], {}, trace(), failing);
    expect(errored).toMatchObject({ passed: false, detail: "judge error: 503" });

    const [missing] = await runChecks([{ judge: "x" }], {}, trace());
    expect(missing?.detail).toBe("no judge configured for this suite");
  });
});
