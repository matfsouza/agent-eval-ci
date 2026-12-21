# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Changed

- Redrew the HTML report in an ink-on-paper style: a hand-drawn flask mark, a pen underline under the title, a sketched verdict box with a small doodle (thumbs-up when nothing blocks, a stop sign when something does), original hand-drawn line icons, a serif for the title and headline numbers, and soft pastel tags. The run summary sits back at the top as plain totals, followed by the scenarios table and the failing runs. Light and dark themes follow the system setting; the underline and status glyphs draw on once, and all motion is off under reduced motion.

- Replaced the hand-drawn art in the HTML report with traced brand art: a smiling magnifier mark, line icons for the run totals and two verdict illustrations (feet up with a coffee when nothing blocks, a raised hand beside a stop sign when something does). Ink follows the text colour and the pastel fills follow the theme, so both read in dark mode.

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

[Unreleased]: https://github.com/matfsouza/agent-eval-ci/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/matfsouza/agent-eval-ci/releases/tag/v0.1.0
