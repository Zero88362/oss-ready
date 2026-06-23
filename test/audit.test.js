import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { auditRepository } from "../src/index.js";
import { renderJson, renderMarkdown } from "../src/render.js";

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

  assert.deepEqual(report.packageMetadata.missing, ["repository", "bugs", "homepage"]);
  assert.equal(json.schemaVersion, 1);
  assert.match(markdown, /Open-source readiness report/);
});
