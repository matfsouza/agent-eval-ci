# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Restyled the HTML report as a quiet document page: page properties instead of stat cards, a verdict callout, status tags, a dot-and-interval pass-rate plot, "baseline → now" deltas, toggle-style failing runs, inline line icons and a readable UTC timestamp. Light and dark themes follow the system setting.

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

[Unreleased]: https://github.com/matfsouza/agent-eval-ci/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/matfsouza/agent-eval-ci/releases/tag/v0.1.0
