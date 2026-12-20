import { describe, expect, it } from "vitest";
import { formatUsd } from "./format.js";

describe("formatUsd", () => {
  it.each([
    [0, "$0"],
    [0.00012, "$0.0001"],
    [0.025, "$0.025"],
    [0.42, "$0.42"],
    [12.5, "$12.50"],
  ])("formats %d as %s", (value, expected) => {
    expect(formatUsd(value)).toBe(expected);
  });
});
