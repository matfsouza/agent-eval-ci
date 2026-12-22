# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-22

### Added

- [Browser demo](https://matfsouza.github.io/agent-eval-ci/) that runs the real engine against a simulated refund agent, in English and Portuguese.
- A README in plain words, with a Portuguese version. The full reference moved to `docs/guide.md`.

### Changed

- Redrew the HTML report in the project's own look: an ASCII dune built from the actual runs, one stroke per run, blue for right and red for wrong. The table turns into a list on narrow screens. Fonts are embedded, so the report is still a single file with no scripts and no external requests.
- The Gemini judge defaults to `gemini-3.5-flash-lite`. Set the judge model in the suite to keep another one.

### Fixed

- Verdict reasons print p-values the same way as the rest of the report, so a tiny p-value reads `p<0.001` instead of `p=0.000`.
- Screen-reader-only labels in the scenarios table no longer widen the page on narrow screens.

## [0.1.0] - 2026-12-20

### Added

- YAML suites validated with zod: tool calls, regex, field equality with tolerance, latency, cost and LLM-judged expectations.
- Module and HTTP adapters. HTTP headers support `${ENV}` placeholders, redirects are refused and responses are capped at 10 MB.
- Runner with a concurrency pool, per-run timeouts and a cost budget shared across suites.
- Gemini, Anthropic and custom-module judges with a pinned, versioned prompt.
- Wilson intervals and a two-proportion z-test against a stored baseline; critical scenarios must pass every run.
- Versioned baseline file that records the judge used per suite.
- Console, markdown, JSON and self-contained HTML reports.
- `agent-eval-ci run` CLI with exit codes 0/1/2/3 and a programmatic API.
- Composite GitHub Action with a job summary and a sticky PR comment.
- Example support agent with a degraded variant, run in CI.

[Unreleased]: https://github.com/matfsouza/agent-eval-ci/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/matfsouza/agent-eval-ci/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/matfsouza/agent-eval-ci/releases/tag/v0.1.0
