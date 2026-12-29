import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditRepository } from "../src/index.js";
import { parseArgs } from "../src/cli.js";
import { renderJson, renderMarkdown, renderPretty } from "../src/render.js";

async function fixture() {
  return mkdtemp(join(tmpdir(), "oss-ready-"));
}

test("reports missing required community files", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  const report = await auditRepository(root);

  assert.equal(report.summary.requiredFailed, 2);
  assert.equal(report.summary.score, 0);
  assert.equal(report.summary.grade, "F");
});

test("finds conventional open-source files and workflows", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  await mkdir(join(root, ".github", "workflows"), { recursive: true });
  await mkdir(join(root, "test"));
  await Promise.all([
    writeFile(join(root, "README.md"), "# Demo\n"),
    writeFile(join(root, "LICENSE"), "MIT\n"),
    writeFile(join(root, "CONTRIBUTING.md"), "# Contributing\n"),
    writeFile(join(root, ".github", "workflows", "ci.yml"), "name: CI\n"),
  ]);

  const report = await auditRepository(root);

  assert.equal(report.summary.requiredFailed, 0);
  assert.equal(report.checks.find((check) => check.id === "ci").passed, true);
  assert.equal(report.checks.find((check) => check.id === "tests").passed, true);
});

test("inspects package metadata and renders stable formats", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ description: "Demo", license: "MIT" }),
  );

  const report = await auditRepository(root);
  const json = JSON.parse(renderJson(report));
  const markdown = renderMarkdown(report);

  assert.deepEqual(report.packageMetadata.missing, [
    "repository",
    "bugs",
    "homepage",
    "engines",
    "keywords",
  ]);
  assert.equal(json.schemaVersion, 2);
  assert.match(markdown, /Open-source readiness report/);
});

test("finds dependency updates, owners, support, and editor files", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));

  await mkdir(join(root, ".github"), { recursive: true });
  await Promise.all([
    writeFile(join(root, ".github", "dependabot.yml"), "version: 2\n"),
    writeFile(join(root, ".github", "CODEOWNERS"), "* @maintainer\n"),
    writeFile(join(root, ".github", "FUNDING.yml"), "github: [maintainer]\n"),
    writeFile(join(root, ".github", "release.yml"), "changelog:\n"),
    writeFile(join(root, "SUPPORT.md"), "# Support\n"),
    writeFile(join(root, ".editorconfig"), "root = true\n"),
  ]);

  const report = await auditRepository(root);
  const byId = Object.fromEntries(report.checks.map((check) => [check.id, check]));

  for (const id of [
    "dependency-updates",
    "codeowners",
    "funding",
    "release-notes",
    "support",
    "editorconfig",
  ]) {
    assert.equal(byId[id].passed, true, `${id} should pass`);
    assert.equal(byId[id].applicable, true);
  }
});

test("accepts Renovate as dependency-update automation", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, "renovate.json"), "{}\n");

  const report = await auditRepository(root);
  const check = report.checks.find((entry) => entry.id === "dependency-updates");

  assert.equal(check.passed, true);
  assert.equal(check.evidence, "renovate.json");
});

test("package metadata check is not applicable without package.json", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, "README.md"), "# Demo\n");
  await writeFile(join(root, "LICENSE"), "MIT\n");

  const report = await auditRepository(root);
  const check = report.checks.find((entry) => entry.id === "package-metadata");

  assert.equal(check.applicable, false);
  assert.equal(report.summary.notApplicable, 1);
  // Required basics alone: 36 of 123 applicable weight points.
  assert.equal(report.summary.score, 29);
  assert.match(renderPretty(report), /Package metadata.*not applicable/);
  assert.match(renderMarkdown(report), /Package metadata.*Not applicable/);
});

test("package metadata check passes with complete metadata", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({
      description: "Demo",
      license: "MIT",
      repository: "github:example/demo",
      bugs: "https://example.com/issues",
      homepage: "https://example.com",
      engines: { node: ">=20" },
      keywords: ["demo"],
    }),
  );

  const report = await auditRepository(root);
  const check = report.checks.find((entry) => entry.id === "package-metadata");

  assert.equal(check.applicable, true);
  assert.equal(check.passed, true);
  assert.equal(report.packageMetadata.complete, true);
});

test("package metadata check fails and names missing fields", async (t) => {
  const root = await fixture();
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    join(root, "package.json"),
    JSON.stringify({ description: "Demo", license: "MIT" }),
  );

  const report = await auditRepository(root);
  const check = report.checks.find((entry) => entry.id === "package-metadata");

  assert.equal(check.passed, false);
  assert.match(check.evidence, /missing: repository, bugs, homepage, engines, keywords/);
});

test("parses --min-score and rejects out-of-range values", () => {
  assert.equal(parseArgs([".", "--min-score", "80"]).minScore, 80);
  assert.equal(parseArgs([]).minScore, null);
  assert.throws(() => parseArgs(["--min-score", "101"]), /between 0 and 100/);
  assert.throws(() => parseArgs(["--min-score", "abc"]), /between 0 and 100/);
});
