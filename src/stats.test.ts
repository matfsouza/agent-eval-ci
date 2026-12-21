import { describe, expect, it } from "vitest";
import { compareToBaseline, judgeRegression, normalCdf, wilsonInterval } from "./stats.js";

describe("normalCdf", () => {
  it.each([
    [0, 0.5],
    [1.959963984540054, 0.975],
    [-1.959963984540054, 0.025],
    [1, 0.8413447],
  ])("Φ(%d) ≈ %d", (x, expected) => {
    expect(normalCdf(x)).toBeCloseTo(expected, 6);
  });
});

describe("wilsonInterval", () => {
  it("matches the reference value for 10/10 passes", () => {
    const { rate, lower, upper } = wilsonInterval({ passes: 10, runs: 10 });
    expect(rate).toBe(1);
    expect(lower).toBeCloseTo(0.7225, 3);
    expect(upper).toBe(1);
  });

  it("matches the reference value for 5/10 passes", () => {
    const { lower, upper } = wilsonInterval({ passes: 5, runs: 10 });
    expect(lower).toBeCloseTo(0.2366, 3);
    expect(upper).toBeCloseTo(0.7634, 3);
  });

  it("never leaves [0, 1] and narrows with more runs", () => {
    const small = wilsonInterval({ passes: 0, runs: 5 });
    const large = wilsonInterval({ passes: 0, runs: 500 });
    expect(small.lower).toBe(0);
    expect(large.upper).toBeLessThan(small.upper);
  });

  it.each([
    { passes: 1, runs: 0 },
    { passes: 11, runs: 10 },
    { passes: -1, runs: 10 },
    { passes: 1.5, runs: 10 },
  ])("rejects invalid input %o", (input) => {
    expect(() => wilsonInterval(input)).toThrow(RangeError);
  });
});

describe("compareToBaseline", () => {
  it("reports no evidence of change for identical results", () => {
    expect(compareToBaseline({ passes: 10, runs: 10 }, { passes: 10, runs: 10 }).pValue).toBe(1);
  });

  it("gives a small p-value for a large drop", () => {
    const result = compareToBaseline({ passes: 10, runs: 10 }, { passes: 4, runs: 10 });
    expect(result.delta).toBeCloseTo(-0.6);
    expect(result.pValue).toBeLessThan(0.01);
  });
});

describe("judgeRegression", () => {
  const baseline = { passes: 10, runs: 10 };

  it("does not block on a single unlucky failure (noise)", () => {
    const verdict = judgeRegression(baseline, { passes: 9, runs: 10 });
    expect(verdict.regressed).toBe(false);
  });

  it("blocks on a large, significant drop", () => {
    const verdict = judgeRegression(baseline, { passes: 6, runs: 10 });
    expect(verdict.regressed).toBe(true);
    expect(verdict.reason).toMatch(/fell 40 points/);
  });

  it("formats p-values in reasons the same way as everywhere else", () => {
    const strong = judgeRegression({ passes: 50, runs: 50 }, { passes: 20, runs: 50 });
    expect(strong.pValue).toBeLessThan(0.001);
    expect(strong.reason).toBe("pass rate fell 60 points (p<0.001)");
    const weak = judgeRegression(baseline, { passes: 8, runs: 10 });
    expect(weak.reason).toMatch(/^not significant \(p=0\.\d\d\)$/);
  });

  it("blocks any failure in a critical scenario", () => {
    const verdict = judgeRegression(baseline, { passes: 9, runs: 10 }, { requireAllPass: true });
    expect(verdict.regressed).toBe(true);
  });

  it("ignores improvements", () => {
    const verdict = judgeRegression({ passes: 5, runs: 10 }, { passes: 10, runs: 10 });
    expect(verdict.regressed).toBe(false);
  });
});
