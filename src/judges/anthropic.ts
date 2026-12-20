import { z } from "zod";
import type { Judge } from "../types.js";
import { buildJudgePrompt, JUDGE_PROMPT_VERSION, JUDGE_SYSTEM_PROMPT } from "./prompt.js";
import { postJson, type RequestOptions } from "./request.js";
import { JudgeError, parseVerdictText } from "./verdict.js";

export const ANTHROPIC_DEFAULT_MODEL = "claude-haiku-5-5";
export const ANTHROPIC_API_VERSION = "2026-10-21";

export interface AnthropicJudgeOptions extends RequestOptions {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

const responseSchema = z.object({
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
  stop_reason: z.string().nullable().optional(),
});

export function createAnthropicJudge(options: AnthropicJudgeOptions): Judge {
  const model = options.model ?? ANTHROPIC_DEFAULT_MODEL;
  const url = `${options.baseUrl ?? "https://api.anthropic.com"}/v1/messages`;
  const source = `anthropic ${model}`;

  return {
    description: `${source} (prompt v${JUDGE_PROMPT_VERSION})`,
    async grade(request) {
      const raw = await postJson(
        "Anthropic",
        url,
        { "x-api-key": options.apiKey, "anthropic-version": ANTHROPIC_API_VERSION },
        {
          model,
          max_tokens: 2048,
          system: JUDGE_SYSTEM_PROMPT,
          messages: [{ role: "user", content: buildJudgePrompt(request) }],
          // Grading one run is a short classification; low effort keeps it cheap.
          output_config: {
            effort: "low",
            format: {
              type: "json_schema",
              schema: {
                type: "object",
                properties: { pass: { type: "boolean" }, reason: { type: "string" } },
                required: ["pass", "reason"],
                additionalProperties: false,
              },
            },
          },
        },
        options,
      );
      const parsed = responseSchema.safeParse(raw);
      if (!parsed.success) throw new JudgeError(`${source} returned an unexpected response`);
      const { content, stop_reason: stopReason } = parsed.data;
      if (stopReason === "refusal" || stopReason === "max_tokens") {
        throw new JudgeError(`${source} stopped early (${stopReason})`);
      }
      const text = content.find((block) => block.type === "text")?.text;
      if (!text) throw new JudgeError(`${source} returned no text`);
      return parseVerdictText(text, source);
    },
  };
}
