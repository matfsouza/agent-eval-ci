import { describe, expect, it } from "vitest";
import { DEFAULT_BASELINE, parseCommand, UsageError } from "./args.js";

describe("parseCommand", () => {
  it("applies defaults", () => {
    expect(parseCommand(["run", "evals/"])).toEqual({
      kind: "run",
      args: {
        paths: ["evals/"],
        baseline: DEFAULT_BASELINE,
        updateBaseline: false,
        reportDir: "reports",
        json: false,
      },
    });
  });

  it("reads every option", () => {
    const command = parseCommand([
      "run",
      "a.yaml",
      "b/",
      "--runs",
      "20",
      "--concurrency=8",
      "--baseline",
      "base.json",
      "--update-baseline",
      "--report-dir",
      "out",
      "--budget-usd",
      "1.5",
      "--alpha",
      "0.01",
      "--min-drop",
      "0.1",
      "--json",
    ]);
    expect(command).toEqual({
      kind: "run",
      args: {
        paths: ["a.yaml", "b/"],
        runs: 20,
        concurrency: 8,
        baseline: "base.json",
        updateBaseline: true,
        reportDir: "out",
        budgetUsd: 1.5,
        alpha: 0.01,
        minDrop: 0.1,
        json: true,
      },
    });
  });

  it("turns reports off", () => {
    const command = parseCommand(["run", "x", "--no-report", "--report-dir", "out"]);
    expect(command.kind === "run" && command.args.reportDir).toBeNull();
  });

  it.each([
    [["--help"], "help"],
    [["-h", "run"], "help"],
    [["--version"], "version"],
    [["-v"], "version"],
  ])("recognizes %o", (argv, kind) => {
    expect(parseCommand(argv).kind).toBe(kind);
  });

  it.each([
    [[], /missing command/],
    [["test", "x"], /unknown command "test"/],
    [["run"], /at least one suite/],
    [["run", "x", "--nope"], /Unknown option/],
    [["run", "x", "--runs", "0"], /--runs must be an integer from 1 to 1000/],
    [["run", "x", "--runs", "2.5"], /--runs/],
    [["run", "x", "--runs", ""], /--runs/],
    [["run", "x", "--concurrency", "65"], /--concurrency/],
    [["run", "x", "--budget-usd=-1"], /--budget-usd must be zero or more/],
    [["run", "x", "--budget-usd", "Infinity"], /--budget-usd/],
    [["run", "x", "--alpha", "1"], /--alpha must be between 0 and 1/],
    [["run", "x", "--min-drop", "abc"], /--min-drop/],
  ])("rejects %o", (argv, message) => {
    expect(() => parseCommand(argv)).toThrow(UsageError);
    expect(() => parseCommand(argv)).toThrow(message);
  });
});
