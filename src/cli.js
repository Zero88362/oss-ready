#!/usr/bin/env node

import { realpathSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import process from "node:process";
import { auditRepository } from "./index.js";
import { renderJson, renderMarkdown, renderPretty } from "./render.js";

const HELP = `oss-ready — audit a repository's open-source readiness

Usage:
  oss-ready [path] [options]

Options:
  --format <pretty|json|markdown>  Output format (default: pretty)
  --output <file>                  Write the report to a file
  --strict                         Exit with code 1 when required checks fail
  --min-score <0-100>              Exit with code 1 when the score is below this
  --help                           Show this help
  --version                        Show the version

Examples:
  oss-ready
  oss-ready ../my-project --format markdown --output OSS-REPORT.md
  oss-ready . --strict
  oss-ready . --min-score 80
`;

export function parseArgs(argv) {
  const options = {
    path: ".",
    format: "pretty",
    output: null,
    strict: false,
    minScore: null,
    help: false,
    version: false,
  };

  let positionalSeen = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--version" || arg === "-v") {
      options.version = true;
    } else if (arg === "--strict") {
      options.strict = true;
    } else if (arg === "--min-score") {
      options.minScore = Number(argv[++i]);
    } else if (arg === "--format" || arg === "-f") {
      options.format = argv[++i];
    } else if (arg === "--output" || arg === "-o") {
      options.output = argv[++i];
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!positionalSeen) {
      options.path = arg;
      positionalSeen = true;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }

  if (!["pretty", "json", "markdown"].includes(options.format)) {
    throw new Error(`Unsupported format: ${options.format}`);
  }
  if ((argv.includes("--format") || argv.includes("-f")) && !options.format) {
    throw new Error("--format requires a value");
  }
  if ((argv.includes("--output") || argv.includes("-o")) && !options.output) {
    throw new Error("--output requires a file path");
  }
  if (
    options.minScore !== null &&
    (!Number.isFinite(options.minScore) || options.minScore < 0 || options.minScore > 100)
  ) {
    throw new Error("--min-score requires a number between 0 and 100");
  }

  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    process.stdout.write(HELP);
    return;
  }

  if (options.version) {
    const { readFile } = await import("node:fs/promises");
    const packageUrl = new URL("../package.json", import.meta.url);
    const pkg = JSON.parse(await readFile(packageUrl, "utf8"));
    process.stdout.write(`${pkg.version}\n`);
    return;
  }

  const report = await auditRepository(resolve(options.path));
  const rendered =
    options.format === "json"
      ? renderJson(report)
      : options.format === "markdown"
        ? renderMarkdown(report)
        : renderPretty(report);

  if (options.output) {
    await writeFile(resolve(options.output), `${rendered}\n`, "utf8");
    process.stdout.write(`Report written to ${resolve(options.output)}\n`);
  } else {
    process.stdout.write(`${rendered}\n`);
  }

  if (options.strict && report.summary.requiredFailed > 0) {
    process.exitCode = 1;
  }
  if (options.minScore !== null && report.summary.score < options.minScore) {
    process.exitCode = 1;
  }
}

// Only run when invoked directly (not when imported by tests). Resolve
// symlinks so the installed `oss-ready` bin shim still counts as direct.
const invokedPath = process.argv[1] ? realpathSync(process.argv[1]) : null;
if (invokedPath === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((error) => {
    process.stderr.write(`oss-ready: ${error.message}\n`);
    process.exitCode = 2;
  });
}
