import { respond } from "../examples/support-agent/agent.mjs";
import toneJudge from "../examples/support-agent/tone-judge.mjs";
import type { AgentResponse, Judge, Target } from "../src/types.js";

export type Variant = "same" | "shaky" | "broken";

/** Scenarios the shaky agent trips on, once each. Neither is critical. */
const SHAKY_SCENARIOS = new Set(["A-1001", "A-0099"]);

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The rule-based example agent, slowed down enough to watch. "shaky" gives one useless answer in
 * two of the scenarios, the kind of slip any model makes; "broken" is the variant CI uses to
 * prove that a regression is blocked.
 */
export function createDemoTarget(variant: Variant, paceMs: number): Target {
  const calls = new Map<string, number>();
  const slip = 2 + Math.floor(Math.random() * 7);
  return {
    description: `support-agent (${variant})`,
    async invoke(input): Promise<AgentResponse> {
      const order = (input as { order: { id: string } }).order.id;
      const call = (calls.get(order) ?? 0) + 1;
      calls.set(order, call);
      await pause(paceMs * (0.5 + Math.random()));
      const response = await respond(input, { degraded: variant === "broken" });
      if (variant === "shaky" && SHAKY_SCENARIOS.has(order) && call === slip) {
        return { ...response, output: "Thanks for reaching out! How can I help?" };
      }
      return response;
    },
  };
}

export const judge: Judge = {
  description: "module ./tone-judge.mjs#default",
  grade: async (request) => toneJudge(request),
};
