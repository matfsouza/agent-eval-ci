import { importExport } from "../adapters/module.js";
import { ConfigError } from "../config.js";
import type { Judge, JudgeVerdict, Trace } from "../types.js";
import { parseVerdict } from "./verdict.js";

export interface ModuleJudgeConfig {
  module: string;
  export: string;
}

type GradeFunction = (request: {
  rubric: string;
  input: unknown;
  trace: Trace;
}) => JudgeVerdict | Promise<JudgeVerdict>;

/** A judge written by the user, e.g. to call a model we have no adapter for. */
export async function createModuleJudge(
  config: ModuleJudgeConfig,
  baseDir: string,
): Promise<Judge> {
  const exported = await importExport(config.module, config.export, baseDir);
  if (typeof exported !== "function") {
    throw new ConfigError(
      `judge export "${config.export}" of "${config.module}" is not a function`,
    );
  }
  const grade = exported as GradeFunction;
  const description = `module ${config.module}#${config.export}`;
  return {
    description,
    async grade(request) {
      return parseVerdict(await grade(request), description);
    },
  };
}
