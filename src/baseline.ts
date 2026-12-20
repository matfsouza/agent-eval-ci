import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { ConfigError } from "./config.js";
import type { PassRate } from "./stats.js";
import type { ScenarioResult } from "./types.js";

export const BASELINE_VERSION = 1;

const passRateSchema = z
  .strictObject({
    passes: z.number().int().nonnegative(),
    runs: z.number().int().positive(),
  })
  .refine((rate) => rate.passes <= rate.runs, { message: "passes cannot exceed runs" });

export const baselineSchema = z.strictObject({
  version: z.literal(BASELINE_VERSION),
  createdAt: z.iso.datetime(),
  /** Judge description per suite, so a prompt or model change is visible. */
  judges: z.record(z.string(), z.string()).default({}),
  scenarios: z.record(z.string(), passRateSchema),
});

export type Baseline = z.infer<typeof baselineSchema>;

export function parseBaseline(source: string, file: string): Baseline {
  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch {
    throw new ConfigError(`${file}: baseline is not valid JSON`);
  }
  const result = baselineSchema.safeParse(raw);
  if (!result.success) {
    throw new ConfigError(`${file}: invalid baseline\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

/** A missing file is not an error: the first run on a repository has no baseline yet. */
export async function readBaseline(file: string): Promise<Baseline | undefined> {
  let source: string;
  try {
    source = await readFile(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new ConfigError(`cannot read baseline "${file}": ${(error as Error).message}`);
  }
  return parseBaseline(source, file);
}

function sortKeys<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(record).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * Builds the next baseline. Suites that ran replace their old entries
 * entirely (so deleted scenarios disappear); suites that did not run this
 * time keep what they had.
 */
export function updateBaseline(
  previous: Baseline | undefined,
  results: ScenarioResult[],
  judges: Record<string, string>,
  now: Date = new Date(),
): Baseline {
  const ranSuites = new Set(results.map((result) => result.suite));
  const scenarios: Record<string, PassRate> = {};
  for (const [key, rate] of Object.entries(previous?.scenarios ?? {})) {
    if (!ranSuites.has(key.slice(0, key.indexOf("/")))) scenarios[key] = rate;
  }
  for (const result of results) {
    if (result.runs.length > 0) {
      scenarios[result.key] = { passes: result.passes, runs: result.runs.length };
    }
  }
  const keptJudges = Object.entries(previous?.judges ?? {}).filter(
    ([suite]) => !ranSuites.has(suite),
  );
  return {
    version: BASELINE_VERSION,
    createdAt: now.toISOString(),
    judges: sortKeys({ ...Object.fromEntries(keptJudges), ...judges }),
    scenarios: sortKeys(scenarios),
  };
}

/** Writes through a temp file so an interrupted job never leaves half a baseline behind. */
export async function writeBaseline(file: string, baseline: Baseline): Promise<void> {
  await mkdir(path.dirname(path.resolve(file)), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  await rename(temp, file);
}
