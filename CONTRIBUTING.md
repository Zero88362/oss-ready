# Contributing

Thanks for helping improve `oss-ready`.

## Development

Requirements:

- Node.js 20 or newer
- no dependency installation is required

Run the tests:

```bash
npm test
```

Run the audit against this repository:

```bash
npm run check
```

## Pull requests

Keep changes focused. Add or update tests when behavior changes, and update the
README when the command-line interface changes. Explain the problem before the
solution so reviewers can evaluate the trade-off.

New checks should be broadly useful, detectable without network access, and
paired with an actionable recommendation.

## Reporting bugs

Use the bug report form and include your operating system, Node.js version,
command, expected result, and actual result. Do not include tokens, private
repository contents, or other secrets.
