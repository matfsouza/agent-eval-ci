# agent-eval-ci

> Regression tests for AI agents. Write scenarios in YAML, run each one many times, and block the pull request when behaviour gets worse.

**Status:** 🚧 Design phase. See [docs/design.md](docs/design.md).

---

## Why

You change a prompt, swap to a cheaper model, or add a tool. Did your agent get worse? Today most teams find out from users.

LLM agents are **non-deterministic**: the same input can pass once and fail the next time. A single manual check proves nothing. `agent-eval-ci` runs every scenario multiple times, measures pass rates with confidence intervals, compares them with the last accepted baseline, and fails CI only when the drop is statistically real.

## Example

```yaml
# evals/fraud.yaml
target: http://localhost:3000/agent # any agent behind HTTP, or a local adapter
runs: 10

scenarios:
  - name: boleto from a different CNPJ is blocked
    input:
      document: fixtures/boleto-beneficiario-diferente.pdf
      supplier_cnpj: "12.345.678/0001-90"
    expect:
      - tool_called: { name: block_invoice }
      - tool_not_called: { name: schedule_payment }
      - output_matches: "(?i)possible fraud|possível fraude"

  - name: invoice above PO is sent for approval
    input:
      invoice_amount: 115000
      po_amount: 100000
    expect:
      - tool_called: { name: request_approval }
      - judge: "The agent explains that the amount is 15% above the purchase order."
```

```
$ npx agent-eval-ci run evals/

 fraud.yaml
   ✔ boleto from a different CNPJ is blocked        10/10   100%
   ✖ invoice above PO is sent for approval           6/10    60%  (baseline 100%, Δ -40%, p<0.01)

 Cost: $0.42 · Tokens: 183k · Duration: 48s
 ✖ Regression detected — see report.html
```

## Features (planned)

- **Scenario files in YAML**, versioned with your code
- **Assertions**: tool called / not called with arguments, regex, JSON schema, numeric tolerance, and LLM-as-judge with a rubric
- **Simulated users** for multi-turn conversations
- **Statistics, not vibes**: N runs per scenario, Wilson confidence intervals, significance test against baseline
- **Cost and latency tracking** per scenario and per model
- **GitHub Action** that comments a summary on the PR and blocks merges on regressions
- **HTML report** with the full transcript of every failing run
- **Adapters**: HTTP, OpenAI-compatible, Anthropic, and plain JavaScript functions

## License

MIT
