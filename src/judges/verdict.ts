import { z } from "zod";
import type { JudgeVerdict } from "../types.js";

export class JudgeError extends Error {
  override name = "JudgeError";
}

export const verdictSchema = z.object({
  pass: z.boolean(),
  reason: z.string().max(2_000),
});

export function parseVerdict(value: unknown, source: string): JudgeVerdict {
  const result = verdictSchema.safeParse(value);
  if (!result.success) {
    throw new JudgeError(`${source} returned an invalid verdict\n${z.prettifyError(result.error)}`);
  }
  return { pass: result.data.pass, reason: result.data.reason };
}

/** Models sometimes wrap JSON in a markdown fence even when asked not to. */
export function parseVerdictText(text: string, source: string): JudgeVerdict {
  const unfenced = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let json: unknown;
  try {
    json = JSON.parse(unfenced);
  } catch {
    throw new JudgeError(`${source} did not answer with JSON`);
  }
  return parseVerdict(json, source);
}
