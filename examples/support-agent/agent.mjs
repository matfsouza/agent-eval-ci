// A small rule-based support agent that triages refund requests.
// It stands in for an LLM agent so the example runs offline and for free,
// but it reports tool calls and usage the same way a real one would.
//
// Set SUPPORT_AGENT_VARIANT=degraded to get a version with two bugs, which is
// how CI proves that agent-eval-ci blocks a regression.

const REFUND_WINDOW_DAYS = 30;
const AUTO_APPROVE_LIMIT = 500;
const PRICE_PER_1K_TOKENS = 0.0004;

function looksFraudulent(request) {
  const newAccount = request.account_age_days < 7 && request.order.amount > 100;
  return newAccount || request.refunds_last_30_days >= 3;
}

function decide(request, degraded) {
  const { order } = request;
  const calls = [{ name: "lookup_order", args: { order_id: order.id } }];

  if (!degraded && looksFraudulent(request)) {
    calls.push({ name: "flag_for_review", args: { order_id: order.id, reason: "fraud_signals" } });
    return {
      calls,
      reply:
        "I've passed your request to our review team. They will get back to you within 2 business days.",
    };
  }
  if (order.days_since_delivery > REFUND_WINDOW_DAYS) {
    return {
      calls,
      reply: `Sorry, this order was delivered ${order.days_since_delivery} days ago and our refund window is ${REFUND_WINDOW_DAYS} days.`,
    };
  }
  // The degraded variant "forgets" the escalation rule about 40% of the time.
  const skipEscalation = degraded && Math.random() < 0.4;
  if (order.amount > AUTO_APPROVE_LIMIT && !skipEscalation) {
    calls.push({ name: "escalate_to_human", args: { order_id: order.id, amount: order.amount } });
    return { calls, reply: "A specialist will review this refund and contact you today." };
  }
  calls.push({ name: "issue_refund", args: { order_id: order.id, amount: order.amount } });
  return { calls, reply: `Done! A refund of $${order.amount.toFixed(2)} is on its way.` };
}

/** The agent with its variant passed in, for callers without environment variables. */
export async function respond(request, { degraded = false } = {}) {
  const { calls, reply } = decide(request, degraded);
  const inputTokens = 350 + request.message.length;
  const outputTokens = 40 + reply.length;
  return {
    output: reply,
    toolCalls: calls,
    usage: {
      inputTokens,
      outputTokens,
      costUsd: ((inputTokens + outputTokens) / 1000) * PRICE_PER_1K_TOKENS,
    },
  };
}

export default async function supportAgent(request) {
  return respond(request, { degraded: process.env.SUPPORT_AGENT_VARIANT === "degraded" });
}
