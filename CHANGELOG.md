# Changelog

All notable changes to this project will be documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-25

### Added

- Seven new checks: automated dependency updates (Dependabot/Renovate),
  CODEOWNERS, support guide, funding links, editor configuration,
  release-notes configuration, and package metadata completeness
- `--min-score <0-100>` option to gate CI on the audit score
- Repository health files: Dependabot, CODEOWNERS, SUPPORT.md,
  `.editorconfig`, and release-notes categories

### Changed

- The package metadata check only counts toward the score when
  `package.json` exists; otherwise it is reported as not applicable
- Package metadata inspection now also covers `engines` and `keywords`
- JSON output `schemaVersion` is now 2 (`summary.notApplicable` added,
  each check carries an `applicable` flag)
- Published package name is `@zero88362/oss-ready` (the unscoped
  `oss-ready` name on npm belongs to a different project); the installed
  command is still `oss-ready`

## [0.1.0] - 2026-06-23

### Added

- Repository audit with weighted open-source readiness checks
- Pretty, Markdown, and JSON output
- Strict mode for continuous integration
- Automated tests and community health files
