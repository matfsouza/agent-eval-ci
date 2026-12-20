# Design: agent-eval-ci

> Written before the first line of code. v0.1 implements single-turn scenarios, the module and HTTP adapters, Gemini/Anthropic/custom judges, the statistics and the reporters described here. Simulated users, the OpenAI-compatible adapter and judge calibration are still on the roadmap.

## 1. Goal

Give teams a fast, cheap, statistically honest answer to one question on every pull request: **did the agent get worse?**

Non-goals for v1: hosting a dashboard, training models, red-teaming at scale.

## 2. Core concepts

| Concept         | Meaning                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------- |
| **Target**      | The agent under test, reached through an adapter (HTTP, Anthropic, OpenAI-compatible, JS function)      |
| **Scenario**    | One input (single- or multi-turn) plus a list of expectations                                           |
| **Run**         | One execution of a scenario. Each scenario runs `N` times                                               |
| **Expectation** | A check on one run: deterministic (tool calls, regex, schema, number) or judged by an LLM with a rubric |
| **Trace**       | Everything that happened in a run: messages, tool calls with arguments, tokens, cost, latency           |
| **Baseline**    | The stored results from the last accepted run on the main branch                                        |

## 3. Architecture

```mermaid
flowchart LR
    yaml[Scenario files] --> loader[Loader + schema validation]
    loader --> runner[Runner<br/>concurrency + retries]
    runner --> adapter[Adapter]
    adapter --> agent[Agent under test]
    runner --> sim[Simulated user<br/>multi-turn]
    runner --> traces[(Traces)]
    traces --> checker[Expectation checkers]
    checker --> judge[LLM judge]
    checker --> stats[Statistics<br/>Wilson CI + significance]
    baseline[(Baseline)] --> stats
    stats --> reporters[Reporters<br/>console · JSON · HTML · PR comment]
```

## 4. Adapter contract

Every adapter returns the same normalized trace, so checkers never care what is behind the target:

```ts
interface Trace {
  messages: { role: "user" | "assistant" | "tool"; content: string }[];
  toolCalls: { name: string; args: unknown; result?: unknown }[];
  output: string;
  usage: { inputTokens: number; outputTokens: number; costUsd: number };
  latencyMs: number;
  error?: string;
}
```

## 5. Statistics

- Each scenario runs `N` times (default 10). Pass rate `p = passes / N`.
- A **Wilson score interval** gives the 95% confidence interval for `p` (robust for small N and for rates near 0% or 100%).
- Regression rule: compare with baseline using a **two-proportion test**. Fail only if the drop is significant _and_ larger than a configurable minimum (default 5 points). This avoids flaky failures from random noise.
- **Critical scenarios** (e.g. fraud) can be marked `required: 100%`, so a single failure blocks.

## 6. LLM-as-judge

- Rubric-based, returns `{ pass, score, reason }` as structured output.
- Judge model and prompt are pinned and versioned; changing them invalidates the baseline explicitly.
- Judge calibration: a small set of human-labelled examples ships with the repo, and agreement with humans is reported.

## 7. CI integration

1. On `main`: run suite → store results as the new baseline (artifact).
2. On PR: run suite → compare with baseline → post a PR comment with a table of changes → exit code `1` on regression.
3. Cost guard: a `--budget-usd` flag aborts if the run would exceed the budget.

## 8. Testing the tester

- Unit tests for every checker and for the statistics (known inputs → known intervals).
- A **fake deterministic agent** with configurable failure rate validates that the regression rule triggers when it should and stays quiet when it should not.

## 9. Integration with AP Autopilot

AP Autopilot is the first real user:

- Extraction scenarios: document → expected fields (accuracy per field).
- Decision scenarios: fraud, three-way match, approval routing.
- Human corrections in AP Autopilot are exported as new scenario files automatically.
