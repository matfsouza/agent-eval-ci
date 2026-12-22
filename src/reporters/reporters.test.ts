import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { updateBaseline } from "../baseline.js";
import { buildReport, type Report } from "../report.js";
import { scenarioResult } from "../testing/results.js";
import {
  COMMENT_MARKER,
  escapeMarkdown,
  renderConsole,
  renderHtml,
  renderJson,
  renderMarkdown,
  shouldUseColor,
  writeReports,
} from "./index.js";

const baseline = updateBaseline(
  undefined,
  [
    scenarioResult({
      suite: "fraud",
      name: "boleto from a different CNPJ is blocked",
      passes: 10,
      runs: 10,
    }),
    scenarioResult({
      suite: "fraud",
      name: "invoice above PO is sent for approval",
      passes: 10,
      runs: 10,
    }),
    scenarioResult({ suite: "fraud", name: "flaky but fine", passes: 10, runs: 10 }),
  ],
  {},
);

function sampleReport(extra: Partial<Report> = {}): Report {
  const report = buildReport(
    [
      scenarioResult({
        suite: "fraud",
        name: "boleto from a different CNPJ is blocked",
        passes: 10,
        runs: 10,
        costPerRun: 0.02,
      }),
      scenarioResult({
        suite: "fraud",
        name: "invoice above PO is sent for approval",
        passes: 6,
        runs: 10,
        costPerRun: 0.022,
      }),
      scenarioResult({ suite: "fraud", name: "flaky but fine", passes: 9, runs: 10 }),
      scenarioResult({ suite: "refunds", name: "brand new", passes: 3, runs: 3 }),
      scenarioResult({
        suite: "refunds",
        name: "pix over limit",
        critical: true,
        passes: 19,
        runs: 20,
      }),
    ],
    baseline,
    { durationMs: 48_000, now: new Date("2026-12-20T10:00:00Z") },
  );
  return { ...report, ...extra };
}

const passing = buildReport([scenarioResult({ passes: 5, runs: 5 })], undefined, {
  durationMs: 900,
});

const hostile = "<img src=x onerror=alert(1)> | **bold** [link](http://evil) @octocat `code`";
const hostileReport = buildReport(
  [scenarioResult({ suite: "s", name: hostile, passes: 0, runs: 2, critical: true })],
  undefined,
  { durationMs: 10 },
);

describe("renderConsole", () => {
  it("prints one line per scenario, grouped by suite", () => {
    const text = renderConsole(sampleReport(), { color: false, reportPath: "reports/report.html" });
    expect(text).toBe(
      [
        "",
        " fraud",
        "   ✔ boleto from a different CNPJ is blocked  10/10  100%",
        "   ✖ invoice above PO is sent for approval     6/10   60%  (baseline 100%, Δ -40%, p=0.01)",
        "   ! flaky but fine                            9/10   90%  (baseline 100%, Δ -10%, p=0.15)",
        "",
        " refunds",
        "   • brand new                                  3/3  100%  (new, no baseline yet)",
        "   ✖ pix over limit                           19/20   95%  (critical scenario failed 1/20 runs)",
        "",
        " Cost: $0.453 · Tokens: 64k · Duration: 48s",
        " ✖ 1 regression, 1 critical failure. Full report: reports/report.html",
        "",
      ].join("\n"),
    );
  });

  it("says so when nothing regressed and prints warnings", () => {
    const text = renderConsole(
      {
        ...passing,
        warnings: ["judge changed"],
        budget: { spentUsd: 1.2, limitUsd: 1, exceeded: true },
      },
      { color: false },
    );
    expect(text).toContain(" ! judge changed");
    expect(text).toContain("Budget of $1.00 reached after $1.20");
    expect(text.trimEnd().endsWith("✔ No regressions")).toBe(true);
  });

  it("pluralizes the summary", () => {
    const twice = buildReport(
      [
        scenarioResult({ name: "a", passes: 0, runs: 10 }),
        scenarioResult({ name: "b", passes: 0, runs: 10 }),
      ],
      updateBaseline(
        undefined,
        [
          scenarioResult({ name: "a", passes: 10, runs: 10 }),
          scenarioResult({ name: "b", passes: 10, runs: 10 }),
        ],
        {},
      ),
    );
    expect(renderConsole(twice, { color: false })).toContain("✖ 2 regressions\n");
  });

  it("adds ANSI colors only when asked", () => {
    expect(renderConsole(passing, { color: true })).toContain("\u001b[");
    expect(renderConsole(passing, { color: false })).not.toContain("\u001b[");
  });
});

describe("shouldUseColor", () => {
  it.each([
    [{ NO_COLOR: "1" }, true, false],
    [{ NO_COLOR: "" }, true, true],
    [{ FORCE_COLOR: "1" }, false, true],
    [{ FORCE_COLOR: "0" }, false, false],
    [{}, true, true],
    [{}, false, false],
  ])("env %o with tty=%s gives %s", (env, isTTY, expected) => {
    expect(shouldUseColor(env, { isTTY })).toBe(expected);
  });
});

describe("renderMarkdown", () => {
  it("starts with the sticky comment marker and lists every scenario", () => {
    const markdown = renderMarkdown(sampleReport());
    expect(
      markdown.startsWith(`${COMMENT_MARKER}\n### ✖ agent-eval-ci: 2 blocking scenarios`),
    ).toBe(true);
    expect(markdown).toContain(
      "| ✖ | fraud / invoice above PO is sent for approval | 6/10 (60%) |",
    );
    expect(markdown).toContain("| • | refunds / brand new | 3/3 (100%) |");
    expect(markdown).toContain("| 100% | -40 | 0.01 |");
    expect(markdown).toContain("| 100% | 0 | 1.00 |");
    expect(markdown).toContain("pix over limit (critical)");
    expect(markdown).toContain("<details><summary>Why it failed</summary>");
    expect(markdown).toContain(
      "First failure in run #7: tool\\_called(approve\\_refund): not called",
    );
  });

  it("is short when everything passes", () => {
    const markdown = renderMarkdown({ ...passing, warnings: ["careful"] });
    expect(markdown).toContain("### ✔ agent-eval-ci: no regressions");
    expect(markdown).toContain("> [!WARNING]\n> careful");
    expect(markdown).not.toContain("<details>");
  });

  it("mentions the budget and caps the failure list", () => {
    const many = buildReport(
      Array.from({ length: 22 }, (_, index) =>
        scenarioResult({ name: `s${index}`, passes: 0, runs: 1, critical: true }),
      ),
      undefined,
      { budget: { spentUsd: 2, limitUsd: 2, exceeded: true } },
    );
    const markdown = renderMarkdown(many);
    expect(markdown).toContain("Budget of $2.00 reached after $2.00");
    expect(markdown).toContain("- and 2 more, see the HTML report");
  });

  it("neutralizes HTML, links, table breaks and mentions", () => {
    const markdown = renderMarkdown(hostileReport);
    expect(markdown).not.toContain("<img");
    expect(markdown).not.toContain("[link](");
    expect(markdown).not.toMatch(/@octocat/);
    expect(escapeMarkdown("a|b\nc")).toBe("a\\|b c");
  });
});

describe("renderJson", () => {
  it("serializes the full report with a version", () => {
    const parsed = JSON.parse(renderJson(sampleReport())) as Record<string, unknown>;
    expect(parsed.reportVersion).toBe(1);
    expect(parsed.blocking).toBe(true);
    expect((parsed.scenarios as unknown[]).length).toBe(5);
  });
});

describe("renderHtml", () => {
  it("is a single file with no scripts or external resources", () => {
    const html = renderHtml(sampleReport());
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("default-src 'none'");
    expect(html).not.toMatch(/<script|<link|src="http/i);
    expect(html).toContain("2 blocking");
    expect(html.length).toBeLessThan(200_000);
  });

  it("opens failing runs of blocking scenarios and shows their traces", () => {
    const html = renderHtml(sampleReport());
    expect(html).toMatch(
      /<details open><summary>.*?<b>fraud\/invoice above PO is sent for approval<\/b>/,
    );
    expect(html).toContain("4 of 10 runs failed");
    expect(html).toContain("&quot;output&quot;: &quot;I cannot help with that.&quot;");
  });

  it("escapes everything that came from the suite or the agent", () => {
    const html = renderHtml(hostileReport);
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });

  it("caps the number of runs shown and handles all-pass reports", () => {
    const big = buildReport([scenarioResult({ passes: 0, runs: 15 })], undefined);
    expect(renderHtml(big)).toContain("5 more failing runs in the JSON report.");
    const html = renderHtml({
      ...passing,
      warnings: ["note"],
      budget: { spentUsd: 1, limitUsd: 1, exceeded: true },
    });
    expect(html).toContain("Every run passed.");
    expect(html).toContain("No regressions");
    expect(html).toContain("Budget of $1.00 reached");
  });
  it("summarizes the verdict and renders a readable timestamp", () => {
    const html = renderHtml(sampleReport());
    expect(html).toContain("<b>2 blocking scenarios.</b> 1 regression and 1 critical failure");
    expect(html).toContain('<time datetime="2026-12-20T10:00:00.000Z"');
    expect(html).toContain("Dec 20, 2026, 10:00 UTC");
    expect(html).toContain("100% → 60%");
    expect(renderHtml(hostileReport)).toContain("<b>1 blocking scenario.</b> 1 critical failure;");
    expect(renderHtml({ ...passing, generatedAt: "not a date" })).toContain(">not a date</time>");
  });

  it("draws the runs as a dune that caves in where they failed", () => {
    const blocked = renderHtml(sampleReport());
    expect(blocked).toContain('class="dune wide"');
    expect(blocked).toContain('<text class="f"');
    expect(renderHtml(passing)).toContain('class="dune slim"');
    expect(renderHtml(passing)).not.toContain('<text class="f"');
    expect(renderHtml({ ...passing, scenarios: [] })).not.toContain('class="dune');
  });

  it("draws one stroke per run until there are too many to count", () => {
    const strokes = (runs: number) =>
      renderHtml(buildReport([scenarioResult({ passes: runs - 1, runs })], undefined));
    expect(strokes(3)).toContain('aria-hidden="true"><i></i><i></i><i class="f"></i></div>');
    expect(strokes(41)).not.toContain('class="runs"');
  });

  it("prints tiny p-values as p<0.001 in the verdict column", () => {
    const collapsed = buildReport(
      [
        scenarioResult({
          suite: "fraud",
          name: "invoice above PO is sent for approval",
          passes: 0,
          runs: 10,
        }),
      ],
      baseline,
      { durationMs: 1_000, now: new Date("2026-12-20T10:00:00Z") },
    );
    const html = renderHtml(collapsed);
    expect(html).toContain("pass rate fell 100 points (p&lt;0.001)");
    expect(html).not.toContain("p=0.000");
  });
});

describe("writeReports", () => {
  it("writes html, json and markdown next to each other", async () => {
    const dir = path.join(await mkdtemp(path.join(tmpdir(), "agent-eval-reports-")), "out");
    const files = await writeReports(dir, passing);
    expect(await readFile(files.markdown, "utf8")).toContain(COMMENT_MARKER);
    expect(JSON.parse(await readFile(files.json, "utf8"))).toHaveProperty("reportVersion", 1);
    expect(await readFile(files.html, "utf8")).toContain("<!DOCTYPE html>");
  });
});
