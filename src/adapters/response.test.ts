import { describe, expect, it } from "vitest";
import { AdapterError, parseAgentResponse } from "./response.js";

describe("parseAgentResponse", () => {
  it("keeps only known fields", () => {
    expect(
      parseAgentResponse(
        {
          output: { decision: "block" },
          toolCalls: [{ name: "block_invoice" }],
          usage: { costUsd: 0 },
          extra: "ignored",
        },
        "agent",
      ),
    ).toEqual({
      output: { decision: "block" },
      toolCalls: [{ name: "block_invoice" }],
      usage: { costUsd: 0 },
    });
  });

  it("allows a null output but not a missing one", () => {
    expect(parseAgentResponse({ output: null }, "agent")).toEqual({ output: null });
    expect(() => parseAgentResponse({ toolCalls: [] }, "agent")).toThrow(/at output/);
  });

  it.each([
    ["a number", 42],
    ["null", null],
    ["an array", [1, 2]],
    ["tool calls that are not a list", { output: "", toolCalls: {} }],
    ["a tool call without a name", { output: "", toolCalls: [{ args: {} }] }],
    [
      "tool arguments that are not an object",
      { output: "", toolCalls: [{ name: "x", args: [1] }] },
    ],
    ["negative cost", { output: "", usage: { costUsd: -1 } }],
    ["infinite cost", { output: "", usage: { costUsd: Infinity } }],
    ["fractional tokens", { output: "", usage: { inputTokens: 1.5 } }],
  ])("rejects %s", (_, value) => {
    expect(() => parseAgentResponse(value, "agent")).toThrow(AdapterError);
  });
});
