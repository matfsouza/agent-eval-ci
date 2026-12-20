import { isDeepStrictEqual } from "node:util";
import type { Expectation } from "./config.js";
import type { CheckOutcome, Judge, ToolCall, Trace } from "./types.js";

export function outputText(output: unknown): string {
  if (typeof output === "string") return output;
  return JSON.stringify(output) ?? "";
}

/** Supports the common "(?i)" inline flag, which JavaScript regexes lack. */
export function compilePattern(pattern: string): RegExp {
  return pattern.startsWith("(?i)") ? new RegExp(pattern.slice(4), "i") : new RegExp(pattern);
}

/** Reads "a.b[0].c" or "a.b.0.c" from a value. Returns undefined when any step is missing. */
export function getPath(value: unknown, fieldPath: string): unknown {
  const keys = fieldPath
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);
  let current: unknown = value;
  for (const key of keys) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function argsMatch(call: ToolCall, expected: Record<string, unknown>): boolean {
  return Object.entries(expected).every(([key, value]) =>
    isDeepStrictEqual(call.args?.[key], value),
  );
}

function show(value: unknown): string {
  return JSON.stringify(value) ?? String(value);
}

async function check(
  expectation: Expectation,
  input: unknown,
  trace: Trace,
  judge: Judge | undefined,
): Promise<CheckOutcome> {
  if ("tool_called" in expectation) {
    const { name, args } = expectation.tool_called;
    const calls = trace.toolCalls.filter((call) => call.name === name);
    const label = `tool_called(${name})`;
    if (calls.length === 0) {
      const called = trace.toolCalls.map((call) => call.name).join(", ") || "none";
      return { label, passed: false, detail: `not called (tools called: ${called})` };
    }
    if (args && !calls.some((call) => argsMatch(call, args))) {
      return {
        label,
        passed: false,
        detail: `called with ${show(calls[0]?.args)}, expected ${show(args)}`,
      };
    }
    return { label, passed: true };
  }

  if ("tool_not_called" in expectation) {
    const { name } = expectation.tool_not_called;
    const count = trace.toolCalls.filter((call) => call.name === name).length;
    return {
      label: `tool_not_called(${name})`,
      passed: count === 0,
      ...(count > 0 && { detail: `called ${count} time(s)` }),
    };
  }

  if ("output_contains" in expectation) {
    const needle = expectation.output_contains;
    const passed = outputText(trace.output).includes(needle);
    return {
      label: `output_contains(${show(needle)})`,
      passed,
      ...(!passed && { detail: "text not found in output" }),
    };
  }

  if ("output_matches" in expectation) {
    const pattern = expectation.output_matches;
    const label = `output_matches(${pattern})`;
    let regex: RegExp;
    try {
      regex = compilePattern(pattern);
    } catch {
      return { label, passed: false, detail: "invalid regular expression" };
    }
    const passed = regex.test(outputText(trace.output));
    return { label, passed, ...(!passed && { detail: "pattern did not match" }) };
  }

  if ("field_equals" in expectation) {
    const { path: fieldPath, value, tolerance } = expectation.field_equals;
    const actual = getPath(trace.output, fieldPath);
    const passed =
      tolerance !== undefined && typeof actual === "number" && typeof value === "number"
        ? Math.abs(actual - value) <= tolerance
        : isDeepStrictEqual(actual, value);
    return {
      label: `field_equals(${fieldPath})`,
      passed,
      ...(!passed && { detail: `got ${show(actual)}, expected ${show(value)}` }),
    };
  }

  if ("max_latency_ms" in expectation) {
    const limit = expectation.max_latency_ms;
    const passed = trace.latencyMs <= limit;
    return {
      label: `max_latency_ms(${limit})`,
      passed,
      ...(!passed && { detail: `took ${Math.round(trace.latencyMs)} ms` }),
    };
  }

  if ("max_cost_usd" in expectation) {
    const limit = expectation.max_cost_usd;
    const cost = trace.usage.costUsd;
    const label = `max_cost_usd(${limit})`;
    if (cost === undefined) return { label, passed: false, detail: "agent did not report cost" };
    return { label, passed: cost <= limit, ...(cost > limit && { detail: `cost $${cost}` }) };
  }

  const rubric =
    typeof expectation.judge === "string" ? expectation.judge : expectation.judge.rubric;
  const label = `judge(${rubric.length > 40 ? `${rubric.slice(0, 37)}...` : rubric})`;
  if (!judge) return { label, passed: false, detail: "no judge configured for this suite" };
  try {
    const verdict = await judge.grade({ rubric, input, trace });
    return { label, passed: verdict.pass, detail: verdict.reason };
  } catch (error) {
    return { label, passed: false, detail: `judge error: ${(error as Error).message}` };
  }
}

export async function runChecks(
  expectations: Expectation[],
  input: unknown,
  trace: Trace,
  judge?: Judge,
): Promise<CheckOutcome[]> {
  if (trace.error !== undefined) {
    return [{ label: "agent", passed: false, detail: trace.error }];
  }
  const outcomes: CheckOutcome[] = [];
  for (const expectation of expectations) {
    outcomes.push(await check(expectation, input, trace, judge));
  }
  return outcomes;
}
