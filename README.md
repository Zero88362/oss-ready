# oss-ready

[![CI](https://github.com/Zero88362/oss-ready/actions/workflows/ci.yml/badge.svg)](https://github.com/Zero88362/oss-ready/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933.svg)](https://nodejs.org/)

**A fast, transparent readiness audit for open-source repositories.**

`oss-ready` is a zero-dependency command-line tool that evaluates the repository
foundations maintainers and contributors depend on: documentation, licensing,
community governance, security policy, automated testing, CI, and contribution
workflows.

It produces a clear score and an actionable report without uploading source code,
calling external services, or requiring project-specific configuration.

## Why oss-ready?

Opening source code is easy. Making a repository understandable, safe to adopt,
and welcoming to contributors takes more work. `oss-ready` turns common
maintainer best practices into a repeatable local check that can run before a
release, during project setup, or in continuous integration.

- **Private by design:** audits run locally and require no network access.
- **Easy to adopt:** no runtime dependencies or configuration files.
- **Actionable:** failed checks include a concrete next step.
- **Automation-friendly:** terminal, Markdown, and stable JSON output.
- **Transparent:** check weights and scoring logic are public and reviewable.

## What it checks

| Check | Level | Weight |
| --- | --- | --- |
| README | required | 18 |
| Open-source license | required | 18 |
| Contribution guide | recommended | 10 |
| Continuous integration | recommended | 10 |
| Automated tests | recommended | 10 |
| Code of conduct | recommended | 8 |
| Security policy | recommended | 8 |
| Automated dependency updates (Dependabot/Renovate) | recommended | 6 |
| Package metadata (`package.json` completeness) | recommended | 6 |
| Issue templates | optional | 5 |
| Ignored generated files (`.gitignore`) | optional | 5 |
| Pull request template | optional | 4 |
| Changelog | optional | 4 |
| Code owners (`CODEOWNERS`) | optional | 4 |
| Support guide (`SUPPORT.md`) | optional | 4 |
| Funding links (`.github/FUNDING.yml`) | optional | 3 |
| Editor configuration (`.editorconfig`) | optional | 3 |
| Release notes configuration (`.github/release.yml`) | optional | 3 |

The package metadata check only counts toward the score when the repository
has a `package.json`; otherwise it is reported as not applicable.

## Quick start

Node.js 20 or newer is required.

```bash
npx @zero88362/oss-ready .
```

Or install it globally (the installed command is `oss-ready`):

```bash
npm install --global @zero88362/oss-ready
oss-ready .
```

From a clone of this repository:

```bash
node ./src/cli.js /path/to/your/repository
```

## Usage

Human-readable terminal output is the default:

```bash
oss-ready .
```

Generate a Markdown report for an issue or pull request:

```bash
oss-ready . --format markdown --output OSS-REPORT.md
```

Use JSON in another tool:

```bash
oss-ready . --format json
```

Fail CI when a required check is missing:

```bash
oss-ready . --strict
```

Or gate on the overall score:

```bash
oss-ready . --min-score 80
```

### Use in GitHub Actions

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npx @zero88362/oss-ready . --strict --min-score 80
```

## Example output

Auditing this repository itself:

```text
OSS readiness: 98/100 (grade A)
17 passed, 1 need attention

✓ README [required] — README.md
✓ Open-source license [required] — LICENSE
✓ Contribution guide [recommended] — CONTRIBUTING.md
✓ Code of conduct [recommended] — CODE_OF_CONDUCT.md
✓ Security policy [recommended] — SECURITY.md
✓ Continuous integration [recommended] — .github/workflows/ci.yml
✓ Automated tests [recommended] — test
✓ Issue templates [optional] — .github/ISSUE_TEMPLATE
✓ Pull request template [optional] — .github/PULL_REQUEST_TEMPLATE.md
✓ Changelog [optional] — CHANGELOG.md
✓ Ignored generated files [optional] — .gitignore
✓ Automated dependency updates [recommended] — .github/dependabot.yml
✓ Code owners [optional] — .github/CODEOWNERS
✓ Support guide [optional] — SUPPORT.md
✗ Funding links [optional]
  Add .github/FUNDING.yml if the project accepts sponsorships, so supporters can find how to contribute financially.
✓ Editor configuration [optional] — .editorconfig
✓ Release notes configuration [optional] — .github/release.yml
✓ Package metadata [recommended] — package.json
```

## Scoring model

Each check has a documented weight in `src/index.js`. Required basics carry the
most weight, while community-health additions contribute smaller amounts. A score
is a prompt for discussion—not a certification and not a measure of code quality.

## Intended users

- maintainers preparing a repository for public release
- contributors evaluating whether a project is ready for collaboration
- organizations defining a lightweight open-source baseline
- developer tooling and CI workflows that need structured readiness data

## Roadmap

- configurable policies and per-check opt-outs
- deeper documentation-content checks (not just file presence)
- remediation references for each check
- reusable GitHub Actions integration

## Project status

`oss-ready` is an early-stage project under active development. The initial
release focuses on deterministic local audits with no network access and no
runtime dependencies. Feedback, real-world repository examples, and focused
contributions are welcome.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). By participating, you agree to follow the
[Code of Conduct](CODE_OF_CONDUCT.md).

## License

MIT
