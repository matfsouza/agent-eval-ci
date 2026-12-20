import type { JudgeConfig } from "../config.js";
import { type Env, requireEnv } from "../env.js";
import type { Judge } from "../types.js";
import { createAnthropicJudge } from "./anthropic.js";
import { createGeminiJudge } from "./gemini.js";
import { createModuleJudge } from "./module.js";

export { ANTHROPIC_DEFAULT_MODEL, createAnthropicJudge } from "./anthropic.js";
export { createGeminiJudge, GEMINI_DEFAULT_MODEL } from "./gemini.js";
export { createModuleJudge } from "./module.js";
export { buildJudgePrompt, JUDGE_PROMPT_VERSION } from "./prompt.js";
export { JudgeError } from "./verdict.js";

export const JUDGE_KEY_VARIABLES = {
  gemini: "GEMINI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
} as const;

export async function createJudge(
  config: JudgeConfig,
  baseDir: string,
  env: Env = process.env,
): Promise<Judge> {
  if ("module" in config) return createModuleJudge(config, baseDir);
  const apiKey = requireEnv(
    env,
    JUDGE_KEY_VARIABLES[config.provider],
    `the ${config.provider} judge`,
  );
  const options = config.model === undefined ? { apiKey } : { apiKey, model: config.model };
  return config.provider === "gemini" ? createGeminiJudge(options) : createAnthropicJudge(options);
}
