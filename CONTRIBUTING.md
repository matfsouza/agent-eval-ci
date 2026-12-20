# Contributing

Thanks for taking the time. Bug reports, scenarios that break the tool and small focused PRs are all welcome.

## Setup

```sh
git clone https://github.com/matfsouza/agent-eval-ci
cd agent-eval-ci
npm ci
npm test
```

Node 24 or later is required.

## Before opening a pull request

```sh
npm run format && npm run lint && npm run typecheck && npx vitest run --coverage
```

CI runs the same commands plus the example suite. Coverage below 95% fails the build.

## Guidelines

- Keep runtime dependencies at `yaml` and `zod`. If something needs a new one, open an issue first.
- Validate external data (HTTP responses, model output, files) with zod at the boundary.
- No `any`. Use `unknown` and narrow it.
- Tests describe behaviour, e.g. `"blocks a significant drop"`, and cover the unhappy paths: malformed input, huge values, empty strings.
- Changing the judge prompt means bumping `JUDGE_PROMPT_VERSION` in `src/judges/prompt.ts`.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/): `feat: ...`, `fix: ...`, `docs: ...`. Keep them small, one logical step each.
- Add a line to the `Unreleased` section of `CHANGELOG.md` for anything users would notice.
