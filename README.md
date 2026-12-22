<a href="https://matfsouza.github.io/agent-eval-ci/">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.gif">
  <img alt="Did your AI agent get worse? A pass rate drawn as a dune of ASCII characters under a night sky: small ups and downs are normal, then it caves in, which is a real drop." src="docs/images/banner-light.gif" width="100%">
</picture>
</a>

<p align="center">
  <a href="https://matfsouza.github.io/agent-eval-ci/"><b>Try the live demo</b></a> ·
  <a href="https://matfsouza.github.io/agent-eval-ci/report.html">Sample report</a> ·
  <a href="docs/guide.md">Guide</a> ·
  <a href="README.pt-BR.md">Português</a>
</p>

<p align="center">
  <a href="https://github.com/matfsouza/agent-eval-ci/actions/workflows/ci.yml"><img src="https://github.com/matfsouza/agent-eval-ci/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/matfsouza/agent-eval-ci/actions/workflows/security.yml"><img src="https://github.com/matfsouza/agent-eval-ci/actions/workflows/security.yml/badge.svg" alt="Security"></a>
</p>

<p align="center"><img alt="The agent-eval-ci icon: a mountain of ASCII characters that falls from blue to red" src="docs/images/icon.png" width="112"></p>

# agent-eval-ci

**Automatic tests that tell you whether a change made your AI worse, before it reaches your users.**

## The problem

Say a store has an AI that answers refund requests. Someone rewrites its instructions or switches to a cheaper model. Is it still following the rules, or did it start refunding fraud?

Testing by hand doesn't settle it. An AI can answer the same question right now and wrong a minute later, so one good answer proves little and one bad answer may be chance.

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/how-dark.png">
  <img alt="Three steps. Ask many times: ten tall lines, each one a right answer. Compare with before: the AI used to get all ten right and now misses six. Tell luck from a problem: one mistake goes in, six mistakes are blocked." src="docs/images/how-light.png" width="100%">
</picture>

1. **You describe what a good answer looks like**, in a short text file.
2. **It asks the AI the same thing many times** and counts how many answers are right.
3. **It compares with the last approved version.** One extra mistake can be luck, and the change goes in. A drop too big to be luck blocks it.

Some situations, like catching fraud, can be marked as critical. In those, a single mistake is enough to block.

## See it working

The [live demo](https://matfsouza.github.io/agent-eval-ci/) runs in your browser, with nothing to install or sign up for. Pick what happened to the store's AI, run 80 tests and watch the verdict.

<a href="https://matfsouza.github.io/agent-eval-ci/#try">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/demo-dark.png">
  <img alt="The live demo after the AI forgot its rules: change blocked, 3 of 6 situations got worse, and a dune that caves in where the answers were wrong" src="docs/images/demo-light.png" width="100%">
</picture>
</a>

To keep the demo free, simple rules play the part of the AI. The tests, the statistics and the verdict are the project's real code.

## What you get

Every run writes a report that shows what got worse, by how much, and exactly what the AI did in each wrong answer. On GitHub, a summary also lands as a comment on the pull request.

<a href="https://matfsouza.github.io/agent-eval-ci/report.html">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/report-dark.png">
  <img alt="Report of the broken example agent: three blocking scenarios, a dune drawn from the 80 runs, and a table with verdicts and one stroke per run" src="docs/images/report-light.png" width="100%">
</picture>
</a>

## Already in use

[AP Autopilot](https://github.com/matfsouza/ap-autopilot), an accounts-payable system that reads invoices with AI, runs agent-eval-ci on every pull request. Its fraud scenarios are critical: if one bad invoice gets through, the change is blocked.

## Use it in your project

```yaml
# evals/refunds.yaml
target: { module: ./agent.mjs }
runs: 10

scenarios:
  - name: small refund is issued
    input: { message: "It arrived broken" }
    expect:
      - tool_called: { name: issue_refund }
      - output_contains: "$40"
```

```sh
npm install --save-dev github:matfsouza/agent-eval-ci
npx agent-eval-ci run evals/ --update-baseline   # save today's result as the reference
npx agent-eval-ci run evals/                     # compare after a change
```

Needs Node 24 or later. The [guide](docs/guide.md) covers every check, the GitHub Action, the command line and the API.

## Under the hood

- **TypeScript, end to end**: a command-line tool, a [GitHub Action](docs/guide.md#using-it-in-ci) and a library that share one engine, which also runs in the demo.
- **Statistics instead of a gut feeling**: [Wilson intervals and a two-proportion z-test](docs/guide.md#how-the-statistics-work) decide what counts as a real drop.
- **Works with any agent**: a local function or an HTTP address. Gemini, Claude or your own code can grade answers that only reading can judge.
- **Tested the way it asks you to test**: more than 200 tests with a 95% coverage floor. Every push also runs a deliberately broken agent and fails if it is not blocked.
- **Safe by default**: keys never reach logs or reports, everything the AI writes is escaped, and the HTML report has no scripts.

The reasoning behind these choices is in the [design notes](docs/design.md).

## Development

```sh
git clone https://github.com/matfsouza/agent-eval-ci
cd agent-eval-ci && npm ci
npm test
npm run build:site && npm run preview:site   # the demo, on your machine
```

See [CONTRIBUTING.md](CONTRIBUTING.md) to propose a change and [SECURITY.md](SECURITY.md) to report a vulnerability.

## Next

- Conversations with several turns and a simulated user
- Adapters that call a model directly
- Publishing to npm

## License

[MIT](LICENSE). Built by [Matheus Ferreira de Souza](https://github.com/matfsouza).
