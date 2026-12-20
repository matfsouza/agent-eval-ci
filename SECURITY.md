# Security policy

## Reporting a vulnerability

Please don't open a public issue. Use GitHub's [private vulnerability reporting](https://github.com/matfsouza/agent-eval-ci/security/advisories/new) instead, with steps to reproduce and the version or commit you tested.

You should get an answer within a week. Once a fix is out, the advisory is published with credit unless you'd rather stay anonymous.

## Supported versions

Only the latest release on `main` gets fixes while the project is below 1.0.

## Scope

Things I'd treat as vulnerabilities:

- API keys or header values ending up in logs, reports, error messages or URLs
- Script injection through the HTML report or the PR comment
- The judge prompt being escapable by agent output in a way that changes the verdict format
- The GitHub Action running untrusted input as shell code

A suite file pointing at a local module runs that module on purpose. That is expected behaviour, not a vulnerability: review suite changes like any other code.

## Automated checks

Every pull request runs CodeQL (TypeScript and the workflows themselves), a gitleaks secret scan and `npm audit` on runtime dependencies. Secret scanning with push protection and Dependabot alerts are enabled on the repository.
