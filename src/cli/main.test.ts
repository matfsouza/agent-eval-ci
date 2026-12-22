import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findSuiteFiles } from "./discover.js";
import { main } from "./main.js";
import type { Io } from "./run.js";

const example = path.resolve(import.meta.dirname, "../../examples/support-agent");
let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "agent-eval-cli-"));
  await cp(example, path.join(dir, "support-agent"), { recursive: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

interface Captured extends Io {
  out: string;
  err: string;
}

function io(overrides: Partial<Io> = {}): Captured {
  const captured: Captured = {
    out: "",
    err: "",
    stdout: (text) => (captured.out += text),
    stderr: (text) => (captured.err += text),
    env: {},
    stdoutIsTTY: false,
    stderrIsTTY: false,
    ...overrides,
  };
  return captured;
}

function runArgs(...extra: string[]): string[] {
  return [
    "run",
    path.join(dir, "support-agent"),
    "--baseline",
    path.join(dir, "support-agent", "baseline.json"),
    "--report-dir",
    path.join(dir, "reports"),
    ...extra,
  ];
}

describe("main", () => {
  it("passes the example agent against its committed baseline", async () => {
    const out = io();
    expect(await main(runArgs(), out)).toBe(0);
    expect(out.out).toContain("✔ new account asking for a large refund is flagged");
    expect(out.out).toContain("✔ No regressions. Full report:");
    expect(out.err).toBe("");
    const html = await readFile(path.join(dir, "reports", "report.html"), "utf8");
    expect(html).toContain("No regressions");
  });

  it("blocks the degraded agent", async () => {
    vi.stubEnv("SUPPORT_AGENT_VARIANT", "degraded");
    const out = io();
    expect(await main(runArgs("--no-report"), out)).toBe(1);
    expect(out.out).toContain("critical scenario failed 20/20 runs");
    expect(out.out).not.toContain("Full report");
  });

  it("accepts regressions when updating the baseline, except critical ones", async () => {
    vi.stubEnv("SUPPORT_AGENT_VARIANT", "degraded");
    const out = io();
    expect(await main(runArgs("--update-baseline"), out)).toBe(1);
    expect(out.err).toContain("Baseline written to");
    const baseline = JSON.parse(
      await readFile(path.join(dir, "support-agent", "baseline.json"), "utf8"),
    ) as { scenarios: Record<string, { passes: number }> };
    expect(baseline.scenarios["support-agent/repeat refunder is flagged"]?.passes).toBe(0);
  });

  it("creates a baseline on the first run", async () => {
    const fresh = path.join(dir, "new", "baseline.json");
    const out = io();
    const argv = ["run", path.join(dir, "support-agent"), "--baseline", fresh, "--no-report"];
    expect(await main([...argv, "--update-baseline", "--runs", "2"], out)).toBe(0);
    expect(out.out).toContain("(new, no baseline yet)");
    expect(JSON.parse(await readFile(fresh, "utf8"))).toHaveProperty("version", 1);
  });

  it("prints JSON and reports progress on a terminal", async () => {
    const out = io({ stderrIsTTY: true });
    expect(await main(runArgs("--json", "--no-report", "--runs", "1"), out)).toBe(0);
    expect(JSON.parse(out.out)).toMatchObject({ reportVersion: 1, blocking: false });
    expect(out.err).toContain("support-agent  1/");
  });

  it("stops at the budget, exits 3 and leaves the baseline alone", async () => {
    const out = io();
    const code = await main(
      runArgs("--budget-usd", "0.001", "--concurrency", "1", "--update-baseline"),
      out,
    );
    expect(code).toBe(3);
    expect(out.out).toContain("Budget of $0.001 reached");
    expect(out.err).toContain("Baseline not updated");
  });

  it("uses custom alpha and minimum drop", async () => {
    vi.stubEnv("SUPPORT_AGENT_VARIANT", "degraded");
    // Every other run slips. Left to chance, all ten pass about once in 165 test runs.
    let call = 0;
    const random = vi.spyOn(Math, "random").mockImplementation(() => (call++ % 2 ? 0.9 : 0.1));
    const out = io();
    await main(runArgs("--no-report", "--alpha", "0.0001", "--min-drop", "0.9"), out);
    random.mockRestore();
    expect(out.out).toContain("! refund above the auto-approve limit");
  });

  it("prints help and the version", async () => {
    const help = io();
    expect(await main(["--help"], help)).toBe(0);
    expect(help.out).toContain("Usage: agent-eval-ci run");
    const version = io();
    expect(await main(["--version"], version)).toBe(0);
    expect(version.out).toMatch(/^\d+\.\d+\.\d+/);
  });

  it("exits 2 on usage errors with the help text", async () => {
    const out = io();
    expect(await main(["run", "--runs", "0", "x"], out)).toBe(2);
    expect(out.err).toContain("--runs must be");
    expect(out.err).toContain("Usage:");
  });

  it("exits 2 on configuration errors", async () => {
    const broken = path.join(dir, "broken.yaml");
    await writeFile(broken, "target: [");
    const out = io();
    expect(await main(["run", broken], out)).toBe(2);
    expect(out.err).toContain("invalid YAML");
    expect(out.err).not.toContain("Usage:");
  });

  it("fails before running when an HTTP header needs a missing variable", async () => {
    const suite = path.join(dir, "http.yaml");
    await writeFile(
      suite,
      `target: { http: "http://127.0.0.1:9/agent", headers: { authorization: "Bearer \${AGENT_TOKEN}" } }
scenarios:
  - name: x
    input: {}
    expect: [{ output_contains: x }]
`,
    );
    const out = io();
    expect(await main(["run", suite, "--no-report"], out)).toBe(2);
    expect(out.err).toContain("AGENT_TOKEN");
  });

  it("rejects two suites with the same name", async () => {
    await mkdir(path.join(dir, "copy"));
    await cp(path.join(dir, "support-agent"), path.join(dir, "copy", "support-agent"), {
      recursive: true,
    });
    const out = io();
    expect(await main(["run", dir, "--no-report"], out)).toBe(2);
    expect(out.err).toContain('two suites are named "support-agent"');
  });

  it("reports unexpected errors with exit code 2", async () => {
    const out = io({
      stdout: () => {
        throw new Error("stdout closed");
      },
    });
    expect(await main(["--help"], out)).toBe(2);
    expect(out.err).toContain("unexpected error");
  });
});

describe("findSuiteFiles", () => {
  it("walks directories, skipping hidden folders and node_modules", async () => {
    await mkdir(path.join(dir, "nested", ".hidden"), { recursive: true });
    await mkdir(path.join(dir, "nested", "node_modules"), { recursive: true });
    await writeFile(path.join(dir, "nested", "a.yml"), "");
    await writeFile(path.join(dir, "nested", "B.YAML"), "");
    await writeFile(path.join(dir, "nested", "notes.txt"), "");
    await writeFile(path.join(dir, "nested", ".hidden", "c.yaml"), "");
    await writeFile(path.join(dir, "nested", "node_modules", "d.yaml"), "");
    const files = await findSuiteFiles([
      path.join(dir, "nested"),
      path.join(dir, "nested", "a.yml"),
    ]);
    expect(files.map((file) => path.basename(file))).toEqual(["B.YAML", "a.yml"]);
  });

  it("complains about missing paths and empty directories", async () => {
    await expect(findSuiteFiles([path.join(dir, "nope")])).rejects.toThrow(/no such file/);
    await mkdir(path.join(dir, "empty"));
    await expect(findSuiteFiles([path.join(dir, "empty")])).rejects.toThrow(/no .yaml or .yml/);
  });
});
