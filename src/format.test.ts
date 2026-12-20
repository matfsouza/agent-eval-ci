import { describe, expect, it } from "vitest";
import {
  formatDelta,
  formatDuration,
  formatPercent,
  formatPValue,
  formatTokens,
  formatUsd,
} from "./format.js";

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

describe("number formatting", () => {
  it.each([
    [formatPercent, 0.6, "60%"],
    [formatPercent, 1, "100%"],
    [formatDelta, -0.4, "-40"],
    [formatDelta, 0.05, "+5"],
    [formatDelta, 0, "0"],
    [formatPValue, 0.0004, "p<0.001"],
    [formatPValue, 0.004, "p<0.01"],
    [formatPValue, 0.231, "p=0.23"],
    [formatTokens, 950, "950"],
    [formatTokens, 183_400, "183k"],
    [formatTokens, 2_450_000, "2.5M"],
    [formatDuration, 840, "840ms"],
    [formatDuration, 48_000, "48s"],
    [formatDuration, 1_500, "1.5s"],
    [formatDuration, 125_000, "2m 5s"],
  ] as const)("%o(%d) is %s", (format, value, expected) => {
    expect(format(value)).toBe(expected);
  });
});
