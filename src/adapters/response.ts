import { z } from "zod";
import type { AgentResponse, ToolCall, Usage } from "../types.js";

export class AdapterError extends Error {
  override name = "AdapterError";
}

const toolCallSchema = z.object({
  name: z.string().min(1),
  args: z.record(z.string(), z.unknown()).optional(),
});

const usageSchema = z.object({
  inputTokens: z.number().int().nonnegative().optional(),
  outputTokens: z.number().int().nonnegative().optional(),
  costUsd: z.number().nonnegative().finite().optional(),
});

const responseSchema = z.object({
  output: z.unknown(),
  toolCalls: z.array(toolCallSchema).max(10_000).optional(),
  usage: usageSchema.optional(),
});

function toolCall(raw: z.infer<typeof toolCallSchema>): ToolCall {
  return raw.args === undefined ? { name: raw.name } : { name: raw.name, args: raw.args };
}

function usage(raw: z.infer<typeof usageSchema>): Usage {
  const result: Usage = {};
  if (raw.inputTokens !== undefined) result.inputTokens = raw.inputTokens;
  if (raw.outputTokens !== undefined) result.outputTokens = raw.outputTokens;
  if (raw.costUsd !== undefined) result.costUsd = raw.costUsd;
  return result;
}

/**
 * Validates whatever an agent handed back. A bare string is accepted as
 * shorthand for `{ output: "..." }`, which keeps toy agents short.
 */
export function parseAgentResponse(value: unknown, source: string): AgentResponse {
  if (typeof value === "string") return { output: value };
  const result = responseSchema.safeParse(value);
  if (!result.success) {
    throw new AdapterError(
      `${source} returned an invalid response\n${z.prettifyError(result.error)}`,
    );
  }
  const response: AgentResponse = { output: result.data.output };
  if (result.data.toolCalls) response.toolCalls = result.data.toolCalls.map(toolCall);
  if (result.data.usage) response.usage = usage(result.data.usage);
  return response;
}
