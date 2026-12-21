/**
 * Statistics used to decide whether an agent really got worse.
 *
 * LLM agents are non-deterministic: the same scenario can pass 9 times and fail
 * once by chance. We therefore treat each scenario as a series of pass/fail
 * trials and reason about the *pass rate*, not about single runs.
 */

import { formatPValue } from "./format.js";

/** 95% confidence → z ≈ 1.96 (two-sided). */
export const Z_95 = 1.959963984540054;

export interface PassRate {
  passes: number;
  runs: number;
}

export interface Interval {
  rate: number;
  lower: number;
  upper: number;
}

function assertPassRate({ passes, runs }: PassRate): void {
  if (!Number.isInteger(passes) || !Number.isInteger(runs) || runs <= 0) {
    throw new RangeError(
      `runs must be a positive integer and passes an integer (got ${passes}/${runs})`,
    );
  }
  if (passes < 0 || passes > runs) {
    throw new RangeError(`passes must be between 0 and runs (got ${passes}/${runs})`);
  }
}

/**
 * Wilson score interval for a binomial proportion.
 *
 * Why Wilson and not the textbook "p ± z·√(p(1−p)/n)"? With few runs or a rate
 * near 0% / 100% — exactly our case (10 runs, ~100% pass) — the textbook
 * interval collapses to zero width or leaves [0, 1]. Wilson stays honest:
 * 10/10 passes gives roughly [72%, 100%], i.e. "probably good, not proven perfect".
 */
export function wilsonInterval(result: PassRate, z: number = Z_95): Interval {
  assertPassRate(result);
  const { passes, runs: n } = result;
  const p = passes / n;
  const z2 = z * z;
  const denominator = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denominator;
  const margin = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denominator;
  // At 0% and 100% the exact bound is 0 or 1; pin it so float rounding
  // never reports 0.9999999… for a perfect run.
  return {
    rate: p,
    lower: passes === 0 ? 0 : Math.max(0, center - margin),
    upper: passes === n ? 1 : Math.min(1, center + margin),
  };
}

/** Standard normal CDF (Abramowitz & Stegun 7.1.26, max error ~1.5e-7). */
export function normalCdf(x: number): number {
  const t = 1 / (1 + (0.3275911 * Math.abs(x)) / Math.SQRT2);
  const poly =
    t *
    (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-(x * x) / 2);
  return x >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}

export interface Comparison {
  baselineRate: number;
  currentRate: number;
  /** currentRate − baselineRate (negative = worse). */
  delta: number;
  /** One-sided p-value for "current is worse than baseline". */
  pValue: number;
}

/**
 * Two-proportion z-test: is the current pass rate lower than the baseline's?
 * Returns a one-sided p-value; small values (e.g. < 0.05) mean the drop is
 * unlikely to be random noise.
 */
export function compareToBaseline(baseline: PassRate, current: PassRate): Comparison {
  assertPassRate(baseline);
  assertPassRate(current);
  const p1 = baseline.passes / baseline.runs;
  const p2 = current.passes / current.runs;
  const pooled = (baseline.passes + current.passes) / (baseline.runs + current.runs);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / baseline.runs + 1 / current.runs));
  // Identical all-pass or all-fail results: no evidence of any change.
  const pValue = se === 0 ? (p2 < p1 ? 0 : 1) : 1 - normalCdf((p1 - p2) / se);
  return { baselineRate: p1, currentRate: p2, delta: p2 - p1, pValue };
}

export interface RegressionPolicy {
  /** Significance level. Default 0.05. */
  alpha?: number;
  /** Ignore drops smaller than this, in rate units (0.05 = 5 points). Default 0.05. */
  minDrop?: number;
  /** Critical scenarios (e.g. fraud) must pass every run. */
  requireAllPass?: boolean;
}

export interface Verdict extends Comparison {
  regressed: boolean;
  reason: string;
}

/**
 * Decides whether a scenario regressed. A drop must be both statistically
 * significant AND large enough to matter, so random noise does not block PRs.
 */
export function judgeRegression(
  baseline: PassRate,
  current: PassRate,
  policy: RegressionPolicy = {},
): Verdict {
  const { alpha = 0.05, minDrop = 0.05, requireAllPass = false } = policy;
  const comparison = compareToBaseline(baseline, current);

  if (requireAllPass && current.passes < current.runs) {
    return {
      ...comparison,
      regressed: true,
      reason: `critical scenario failed ${current.runs - current.passes}/${current.runs} runs`,
    };
  }
  if (-comparison.delta < minDrop) {
    return { ...comparison, regressed: false, reason: "drop below minimum threshold" };
  }
  if (comparison.pValue >= alpha) {
    return {
      ...comparison,
      regressed: false,
      reason: `not significant (${formatPValue(comparison.pValue)})`,
    };
  }
  return {
    ...comparison,
    regressed: true,
    reason: `pass rate fell ${(comparison.delta * -100).toFixed(0)} points (${formatPValue(comparison.pValue)})`,
  };
}
