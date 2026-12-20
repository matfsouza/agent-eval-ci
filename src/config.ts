import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

const record = z.record(z.string(), z.unknown());

const expectation = z.union([
  z.strictObject({
    tool_called: z.strictObject({ name: z.string().min(1), args: record.optional() }),
  }),
  z.strictObject({ tool_not_called: z.strictObject({ name: z.string().min(1) }) }),
  z.strictObject({ output_contains: z.string().min(1) }),
  z.strictObject({ output_matches: z.string().min(1) }),
  z.strictObject({
    field_equals: z.strictObject({
      path: z.string().min(1),
      value: z.unknown(),
      tolerance: z.number().nonnegative().optional(),
    }),
  }),
  z.strictObject({ max_latency_ms: z.number().positive() }),
  z.strictObject({ max_cost_usd: z.number().nonnegative() }),
  z.strictObject({
    judge: z.union([z.string().min(1), z.strictObject({ rubric: z.string().min(1) })]),
  }),
]);

const target = z.union([
  z.url().transform((url) => ({ http: url, headers: {} as Record<string, string> })),
  z.strictObject({
    http: z.url(),
    headers: z.record(z.string(), z.string()).default({}),
  }),
  z.strictObject({ module: z.string().min(1), export: z.string().default("default") }),
]);

const judgeConfig = z.union([
  z.strictObject({
    provider: z.enum(["gemini", "anthropic"]),
    model: z.string().min(1).optional(),
  }),
  z.strictObject({ module: z.string().min(1), export: z.string().default("default") }),
]);

const scenario = z.strictObject({
  name: z.string().min(1),
  input: z.unknown(),
  expect: z.array(expectation).min(1),
  critical: z.boolean().default(false),
  runs: z.number().int().positive().max(1000).optional(),
});

export const suiteSchema = z.strictObject({
  // Baseline keys are "<suite>/<scenario>", so the suite part must not contain a slash.
  name: z
    .string()
    .min(1)
    .regex(/^[^/]+$/, "suite names cannot contain '/'")
    .optional(),
  target,
  runs: z.number().int().positive().max(1000).default(10),
  concurrency: z.number().int().positive().max(64).default(4),
  timeout_ms: z.number().int().positive().default(30_000),
  judge: judgeConfig.optional(),
  scenarios: z.array(scenario).min(1),
});

export type Expectation = z.infer<typeof expectation>;
export type Scenario = z.infer<typeof scenario>;
export type TargetConfig = z.infer<typeof target>;
export type JudgeConfig = z.infer<typeof judgeConfig>;

export interface Suite extends z.infer<typeof suiteSchema> {
  name: string;
  /** Directory of the suite file; relative paths in it resolve from here. */
  baseDir: string;
}

export class ConfigError extends Error {
  override name = "ConfigError";
}

function assertUniqueNames(suite: { scenarios: { name: string }[] }, file: string): void {
  const seen = new Set<string>();
  for (const { name } of suite.scenarios) {
    if (seen.has(name)) throw new ConfigError(`${file}: duplicate scenario name "${name}"`);
    seen.add(name);
  }
}

export function parseSuite(source: string, file: string): Suite {
  let raw: unknown;
  try {
    raw = parseYaml(source);
  } catch (error) {
    throw new ConfigError(`${file}: invalid YAML — ${(error as Error).message}`);
  }
  const result = suiteSchema.safeParse(raw);
  if (!result.success) {
    throw new ConfigError(`${file}: invalid suite\n${z.prettifyError(result.error)}`);
  }
  assertUniqueNames(result.data, file);
  return {
    ...result.data,
    name: result.data.name ?? path.basename(file).replace(/\.ya?ml$/i, ""),
    baseDir: path.dirname(path.resolve(file)),
  };
}

export async function loadSuite(file: string): Promise<Suite> {
  let source: string;
  try {
    source = await readFile(file, "utf8");
  } catch {
    throw new ConfigError(`cannot read suite file "${file}"`);
  }
  return parseSuite(source, file);
}
