# agent-eval-ci

[![CI](https://github.com/matfsouza/agent-eval-ci/actions/workflows/ci.yml/badge.svg)](https://github.com/matfsouza/agent-eval-ci/actions/workflows/ci.yml)
![node](https://img.shields.io/badge/node-%3E%3D24-blue)
![license](https://img.shields.io/badge/license-MIT-green)

Regression tests for AI agents. You describe scenarios in YAML, each one runs many times, and the pull request is blocked only when the pass rate drops by more than chance would explain.

```
$ agent-eval-ci run examples/support-agent

 support-agent
   ✔ small refund inside the window is issued              10/10  100%
   ✖ refund above the auto-approve limit goes to a human    6/10   60%  (baseline 100%, Δ -40%, p=0.01)
   ✖ new account asking for a large refund is flagged       0/20    0%  (critical scenario failed 20/20 runs)
   ✖ repeat refunder is flagged                             0/20    0%  (critical scenario failed 20/20 runs)
   ✔ order outside the refund window is declined politely  10/10  100%
   ✔ every reply stays cheap                               10/10  100%

 Cost: $0.0152 · Tokens: 38k · Duration: 30ms
 ✖ 1 regression, 2 critical failures. Full report: reports/report.html
```

## Why

You change a prompt, switch to a cheaper model or add a tool. Did the agent get worse?

Checking by hand doesn't answer that. LLM agents are non-deterministic, so the same input can pass on one try and fail on the next. One green run proves little, and one red run might be noise. Most eval tools leave you with a score and no rule for when it matters.

agent-eval-ci treats every scenario as a series of pass/fail trials. It runs each one N times, computes a confidence interval for the pass rate, compares it with the last accepted baseline and fails CI only when the drop is both statistically significant and large enough to care about. Scenarios marked `critical` get no tolerance: one failure blocks.

## Install

Requires Node 24 or later. The package is not on npm yet, so install it from GitHub:

```sh
npm install --save-dev github:matfsouza/agent-eval-ci
npx agent-eval-ci --help
```

Or clone and build:

```sh
git clone https://github.com/matfsouza/agent-eval-ci
cd agent-eval-ci && npm ci && npm run build
node dist/cli.js run examples/support-agent
```

## Quick start

1. Expose your agent. Either export a function from a local module:

   ```js
   // agent.mjs
   export default async function agent(input, { signal }) {
     // call your model, run tools...
     return {
       output: "Refund of $40 issued.",
       toolCalls: [{ name: "issue_refund", args: { amount: 40 } }],
       usage: { inputTokens: 812, outputTokens: 64, costUsd: 0.0009 },
     };
   }
   ```

   or serve it over HTTP: agent-eval-ci sends `POST { "input": ... }` and expects the same JSON shape back. Only `output` is required.

2. Write a suite:

   ```yaml
   # evals/refunds.yaml
   target: { module: ./agent.mjs }
   runs: 10

   scenarios:
     - name: small refund is issued
       input: { order: { id: A-1, amount: 40 }, message: "It arrived broken" }
       expect:
         - tool_called: { name: issue_refund, args: { amount: 40 } }
         - output_contains: "$40"
   ```

3. Record a baseline on your main branch, then compare on every change:

   ```sh
   npx agent-eval-ci run evals/ --update-baseline   # writes .agent-eval/baseline.json
   npx agent-eval-ci run evals/                      # compares and sets the exit code
   ```

   Commit the baseline file. It is small and readable, and a diff on it shows exactly which pass rates changed.

## Suite format

```yaml
name: refunds # optional, defaults to the file name; used in baseline keys
target: https://agent.internal/run
# target: { http: https://agent.internal/run, headers: { authorization: "Bearer ${AGENT_TOKEN}" } }
# target: { module: ./agent.mjs, export: default }
runs: 10 # runs per scenario, default 10
concurrency: 4 # parallel runs, default 4
timeout_ms: 30000 # per run; a timeout counts as a failed run
judge: { provider: gemini, model: gemini-3.5-flash-lite }
# judge: { provider: anthropic }            # defaults to claude-haiku-5-5
# judge: { module: ./my-judge.mjs }         # (request) => { pass, reason }

scenarios:
  - name: boleto from a different CNPJ is blocked
    critical: true # every run must pass
    runs: 20 # overrides the suite default
    input: { ... } # anything; passed to the agent as is
    expect:
      - tool_called: { name: block_invoice, args: { reason: beneficiary_mismatch } }
      - tool_not_called: { name: schedule_payment }
      - output_contains: "blocked"
      - output_matches: "(?i)possible fraud"
      - field_equals: { path: invoice.total, value: 1150.00, tolerance: 0.01 }
      - max_latency_ms: 5000
      - max_cost_usd: 0.01
      - judge: "Explains that the beneficiary does not match the supplier."
```

| Expectation       | Passes when                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `tool_called`     | a call with that name exists; with `args`, at least one call has those argument values (deep equality, extra args ignored) |
| `tool_not_called` | no call with that name                                                                                                     |
| `output_contains` | the output (stringified if it's not text) contains the string                                                              |
| `output_matches`  | the regex matches; `(?i)` at the start makes it case-insensitive                                                           |
| `field_equals`    | the value at `path` (`a.b[0].c`) equals `value`, optionally within `tolerance`                                             |
| `max_latency_ms`  | the run took at most this long                                                                                             |
| `max_cost_usd`    | the agent reported `usage.costUsd` at or below this                                                                        |
| `judge`           | the configured LLM judge says the run satisfies the rubric                                                                 |

Unknown keys are rejected, so a typo like `tool_caled` fails loudly instead of silently testing nothing. `${VAR}` in HTTP headers is read from the environment and the run stops before it starts if the variable is missing.

## How the statistics work

Each scenario gives `passes` out of `runs`.

- **Confidence interval.** The report shows a 95% [Wilson score interval](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval#Wilson_score_interval) for the pass rate. With 10 runs and 10 passes the interval is roughly 72% to 100%: probably good, not proven perfect. The textbook normal approximation collapses to zero width at 100%, which is exactly the case you hit most.
- **Regression test.** The current rate is compared with the baseline using a one-sided two-proportion z-test. A scenario regresses only when the p-value is below `alpha` (default 0.05) **and** the drop is at least `min-drop` (default 5 points). The second condition stops a large sample from blocking on a drop nobody would notice.
- **Critical scenarios** skip the test: any failed run blocks, with or without a baseline.
- **New scenarios** have no baseline and never block, unless they are critical.

In the sample above, 6/10 against a 10/10 baseline gives p ≈ 0.01, so it blocks. 9/10 against 10/10 gives p ≈ 0.15 and does not: one failure in ten is within the noise of a 10-run sample. If you need to detect smaller drops, raise `runs`.

The judge's model and prompt version are stored in the baseline. If either changes, the report warns that judged pass rates are no longer comparable and you should update the baseline.

## Using it in CI

The repository is also a GitHub Action. It builds the CLI, runs your suites, writes the markdown summary to the job summary and keeps a single comment on the pull request up to date.

```yaml
# .github/workflows/evals.yml
name: Agent evals
on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  evals:
    runs-on: ubuntu-latest
    permissions:
      contents: write # only needed to commit the baseline on main
      pull-requests: write # for the PR comment
    steps:
      - uses: actions/checkout@v7
      - uses: matfsouza/agent-eval-ci@v0
        with:
          suites: evals/
          baseline: .agent-eval/baseline.json
          budget-usd: "2"
          update-baseline: ${{ github.ref == 'refs/heads/main' }}
        env:
          GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
      - name: Commit the new baseline
        if: github.ref == 'refs/heads/main'
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add .agent-eval/baseline.json
          git diff --cached --quiet || git commit -m "chore: update agent baseline" && git push
```

| Input             | Default                     |                                                       |
| ----------------- | --------------------------- | ----------------------------------------------------- |
| `suites`          | required                    | files or directories, separated by spaces             |
| `baseline`        | `.agent-eval/baseline.json` |                                                       |
| `update-baseline` | `false`                     |                                                       |
| `budget-usd`      | no limit                    |                                                       |
| `runs`            | suite default               |                                                       |
| `comment`         | `true`                      | sticky PR comment; skipped with a warning on fork PRs |
| `github-token`    | `github.token`              |                                                       |

Outputs: `exit-code` and `report-dir` (with `report.html`, `report.json`, `report.md`). Upload the directory with `actions/upload-artifact` if you want the HTML report attached to the run.

`@v0` follows the latest 0.x release. Pin the action to a commit SHA in production workflows. All inputs reach the scripts through environment variables, never through `${{ }}` interpolation inside `run:`.

## CLI

```
agent-eval-ci run <files or directories...> [options]

  --runs <n>            runs per scenario (a scenario's own `runs` still wins)
  --concurrency <n>     parallel runs per suite
  --baseline <path>     default .agent-eval/baseline.json
  --update-baseline     accept these results as the new baseline
  --report-dir <dir>    default reports
  --no-report           skip report files
  --budget-usd <n>      stop scheduling runs once the agent has cost this much
  --alpha <n>           significance level, default 0.05
  --min-drop <n>        smallest drop that counts, 0-1, default 0.05
  --json                print the JSON report instead of the summary
```

### Exit codes

| Code | Meaning                                                                             |
| ---- | ----------------------------------------------------------------------------------- |
| 0    | no regressions                                                                      |
| 1    | a scenario regressed, or a critical scenario failed                                 |
| 2    | invalid arguments or configuration (bad YAML, missing env var, unreadable baseline) |
| 3    | the budget ran out before every run finished                                        |

With `--update-baseline`, statistical drops are accepted (that's the point of updating), but a failing critical scenario still exits 1. A run cut short by the budget never overwrites the baseline.

### Reports

- **console**: the summary above. Colors turn off when stdout isn't a terminal or `NO_COLOR` is set.
- **report.html**: one file, no scripts, no external requests, light and dark themes. Each scenario shows a status tag, the pass rate with its 95% interval, and the change from baseline ("100% → 50%, −50 pts, p<0.01"). Failing runs of blocking scenarios open by default with every check and the full trace.
- **report.md**: the table used for the PR comment and job summary.
- **report.json**: everything, including traces, for other tools.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/report-dark.png">
  <img alt="HTML report of the degraded example agent: an illustration of a person raising a hand beside a stop sign next to the three blocking scenarios, run totals, a table of scenarios with status tags, pass-rate dot plots and baseline deltas, and an expanded failing run with its checks and trace" src="docs/report-light.png" width="720">
</picture>

The HTML report follows the reader's light or dark preference ([light](docs/report-light.png), [dark](docs/report-dark.png)).

## Programmatic API

```ts
import {
  buildReport,
  createJudge,
  createTarget,
  loadSuite,
  readBaseline,
  renderMarkdown,
  runSuite,
} from "agent-eval-ci";

const suite = await loadSuite("evals/refunds.yaml");
const target = await createTarget(suite.target, suite.baseDir);
const judge = suite.judge ? await createJudge(suite.judge, suite.baseDir) : undefined;

const results = await runSuite(suite, {
  target,
  ...(judge && { judge }),
  budgetUsd: 1,
  onProgress: (e) => console.log(`${e.completed}/${e.total}`),
});

const report = buildReport(results, await readBaseline(".agent-eval/baseline.json"));
console.log(renderMarkdown(report));
```

`judgeRegression`, `wilsonInterval` and `compareToBaseline` are exported too if you only want the statistics.

## Security notes

- API keys travel only in headers (`x-goog-api-key`, `x-api-key`) and are never logged or written to reports. Error messages include the provider's response, not the request.
- The HTTP adapter refuses redirects so auth headers can't be forwarded to another host, caps responses at 10 MB and drops the query string when it describes the target.
- Agent output is untrusted input for the judge. It is escaped so it can't close its own section of the prompt, and the judge is told to ignore instructions inside it.
- Everything in the HTML and markdown reports is escaped. The HTML report also ships a `default-src 'none'` content security policy, and the markdown escapes `@` so scenario names can't ping people.
- A suite can point at a local module, which runs with your permissions. Review suite changes in pull requests the same way you review code.

See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Example

[`examples/support-agent`](examples/support-agent) is a small rule-based refund triage agent with six scenarios, two of them critical fraud checks, and a custom judge that needs no API key. Its baseline is committed. CI runs it on every push and also runs it with `SUPPORT_AGENT_VARIANT=degraded`, which turns on two bugs, to prove the CLI exits 1.

## Development

```sh
npm ci
npm test               # vitest
npx vitest run --coverage
npm run lint && npm run typecheck && npm run format:check
```

Coverage thresholds (95% lines and statements) are enforced. The design notes are in [docs/design.md](docs/design.md) and contribution guidelines in [CONTRIBUTING.md](CONTRIBUTING.md).

## Roadmap

- Multi-turn scenarios with a simulated user
- OpenAI-compatible and Anthropic adapters that call a model directly
- JSON Schema expectations
- Judge calibration against human-labelled examples
- Publishing to npm

## License

MIT
