import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { UsageError } from "./args.js";

const SUITE_FILE = /\.ya?ml$/i;
const SKIPPED_DIRS = new Set(["node_modules"]);

async function walk(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const found: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".") || SKIPPED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(full)));
    else if (entry.isFile() && SUITE_FILE.test(entry.name)) found.push(full);
  }
  return found;
}

/** Expands directories into the YAML files under them, sorted and without duplicates. */
export async function findSuiteFiles(paths: string[]): Promise<string[]> {
  const files = new Set<string>();
  for (const given of paths) {
    let info;
    try {
      info = await stat(given);
    } catch {
      throw new UsageError(`no such file or directory: ${given}`);
    }
    if (info.isDirectory()) {
      for (const file of await walk(given)) files.add(path.normalize(file));
    } else {
      files.add(path.normalize(given));
    }
  }
  if (files.size === 0) {
    throw new UsageError(`no .yaml or .yml suites found in ${paths.join(", ")}`);
  }
  return [...files].sort();
}
