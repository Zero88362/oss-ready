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

- README and an open-source license
- contribution, conduct, and security policies
- automated tests and continuous integration
- issue and pull request templates
- changelog and `.gitignore`
- common package metadata

## Quick start

Node.js 20 or newer is required.

```bash
npx oss-ready .
```

Until the first npm release, clone the repository and run:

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

## Example output

```text
OSS readiness: 91/100 (grade A)
9 passed, 2 need attention

✓ README [required] — README.md
✓ Open-source license [required] — LICENSE
✗ Security policy [recommended]
  Add SECURITY.md with a private vulnerability-reporting path.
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

- configurable policies and score thresholds
- deeper package metadata and documentation checks
- machine-readable rule identifiers and remediation references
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
