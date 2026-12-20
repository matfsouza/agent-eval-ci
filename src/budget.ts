import { formatUsd } from "./format.js";
import type { ScenarioResult } from "./types.js";

/** Tracks spend across every suite in one invocation of the CLI. */
export class CostBudget {
  #spentUsd = 0;

  constructor(readonly limitUsd: number) {
    if (!Number.isFinite(limitUsd) || limitUsd < 0) {
      throw new RangeError(`budget must be a non-negative number of dollars (got ${limitUsd})`);
    }
  }

  get spentUsd(): number {
    return this.#spentUsd;
  }

  get exhausted(): boolean {
    return this.#spentUsd >= this.limitUsd;
  }

  add(costUsd: number): void {
    this.#spentUsd += costUsd;
  }
}

export class BudgetExceededError extends Error {
  override name = "BudgetExceededError";

  constructor(
    readonly spentUsd: number,
    readonly limitUsd: number,
    /** Scenarios that had at least one run before the budget ran out. */
    readonly results: ScenarioResult[],
  ) {
    super(`spent ${formatUsd(spentUsd)} of a ${formatUsd(limitUsd)} budget, stopped early`);
  }
}
