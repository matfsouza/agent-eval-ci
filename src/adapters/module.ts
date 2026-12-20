import path from "node:path";
import { pathToFileURL } from "node:url";
import { ConfigError } from "../config.js";
import type { Target } from "../types.js";
import { parseAgentResponse } from "./response.js";

export interface ModuleTargetConfig {
  module: string;
  export: string;
}

type AgentFunction = (input: unknown, context: { signal: AbortSignal }) => unknown;

/** Loads a named export from a local module, resolving the path from `baseDir`. */
export async function importExport(
  specifier: string,
  exportName: string,
  baseDir: string,
): Promise<unknown> {
  const file = path.resolve(baseDir, specifier);
  let loaded: Record<string, unknown>;
  try {
    loaded = (await import(pathToFileURL(file).href)) as Record<string, unknown>;
  } catch (error) {
    throw new ConfigError(`cannot load module "${specifier}": ${(error as Error).message}`);
  }
  if (!Object.hasOwn(loaded, exportName)) {
    throw new ConfigError(`module "${specifier}" has no export named "${exportName}"`);
  }
  return loaded[exportName];
}

export async function createModuleTarget(
  config: ModuleTargetConfig,
  baseDir: string,
): Promise<Target> {
  const exported = await importExport(config.module, config.export, baseDir);
  if (typeof exported !== "function") {
    throw new ConfigError(`export "${config.export}" of "${config.module}" is not a function`);
  }
  const agent = exported as AgentFunction;
  const description = `module ${config.module}#${config.export}`;
  return {
    description,
    async invoke(input, signal) {
      return parseAgentResponse(await agent(input, { signal }), description);
    },
  };
}
