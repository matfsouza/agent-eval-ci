import type { TargetConfig } from "../config.js";
import type { Env } from "../env.js";
import type { Target } from "../types.js";
import { createHttpTarget } from "./http.js";
import { createModuleTarget } from "./module.js";

export { AdapterError, parseAgentResponse } from "./response.js";
export { createHttpTarget, redactUrl } from "./http.js";
export { createModuleTarget } from "./module.js";

export async function createTarget(
  config: TargetConfig,
  baseDir: string,
  env: Env = process.env,
): Promise<Target> {
  return "http" in config ? createHttpTarget(config, env) : createModuleTarget(config, baseDir);
}
