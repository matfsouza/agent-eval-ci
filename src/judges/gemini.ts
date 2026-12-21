import { z } from "zod";
import type { Judge } from "../types.js";
import { buildJudgePrompt, JUDGE_PROMPT_VERSION, JUDGE_SYSTEM_PROMPT } from "./prompt.js";
import { postJson, type RequestOptions } from "./request.js";
import { JudgeError, parseVerdictText } from "./verdict.js";

export const GEMINI_DEFAULT_MODEL = "gemini-3.5-flash-lite";

export interface GeminiJudgeOptions extends RequestOptions {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }).optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

const MODEL_NAME = /^[A-Za-z0-9.\-_]+$/;

export function createGeminiJudge(options: GeminiJudgeOptions): Judge {
  const model = options.model ?? GEMINI_DEFAULT_MODEL;
  if (!MODEL_NAME.test(model)) throw new JudgeError(`invalid Gemini model name "${model}"`);
  const baseUrl = options.baseUrl ?? "https://generativelanguage.googleapis.com/v1beta";
  const url = `${baseUrl}/models/${model}:generateContent`;
  const source = `gemini ${model}`;

  return {
    description: `${source} (prompt v${JUDGE_PROMPT_VERSION})`,
    async grade(request) {
      const raw = await postJson(
        "Gemini",
        url,
        { "x-goog-api-key": options.apiKey },
        {
          systemInstruction: { parts: [{ text: JUDGE_SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: buildJudgePrompt(request) }] }],
          generationConfig: {
            temperature: 0,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: { pass: { type: "BOOLEAN" }, reason: { type: "STRING" } },
              required: ["pass", "reason"],
            },
          },
        },
        options,
      );
      const parsed = responseSchema.safeParse(raw);
      if (!parsed.success) throw new JudgeError(`${source} returned an unexpected response`);
      const blocked = parsed.data.promptFeedback?.blockReason;
      if (blocked) throw new JudgeError(`${source} blocked the prompt (${blocked})`);
      const candidate = parsed.data.candidates?.[0];
      const text = candidate?.content?.parts.map((part) => part.text ?? "").join("") ?? "";
      if (!text) {
        throw new JudgeError(
          `${source} returned no text (${candidate?.finishReason ?? "no candidates"})`,
        );
      }
      return parseVerdictText(text, source);
    },
  };
}
