import { access, readFile, stat } from "node:fs/promises";
import { basename, join } from "node:path";

const CHECKS = [
  {
    id: "readme",
    title: "README",
    level: "required",
    weight: 18,
    advice: "Add a README that explains the problem, installation, and basic usage.",
    files: ["README.md", "README.rst", "README.txt", "README"],
  },
  {
    id: "license",
    title: "Open-source license",
    level: "required",
    weight: 18,
    advice: "Add an OSI-compatible LICENSE file so others know how they may use the project.",
    files: ["LICENSE", "LICENSE.md", "LICENSE.txt", "COPYING"],
  },
  {
    id: "contributing",
    title: "Contribution guide",
    level: "recommended",
    weight: 10,
    advice: "Add CONTRIBUTING.md with setup, testing, and pull-request instructions.",
    files: ["CONTRIBUTING.md", ".github/CONTRIBUTING.md"],
  },
  {
    id: "code-of-conduct",
    title: "Code of conduct",
    level: "recommended",
    weight: 8,
    advice: "Add CODE_OF_CONDUCT.md to set expectations for community participation.",
    files: ["CODE_OF_CONDUCT.md", ".github/CODE_OF_CONDUCT.md"],
  },
  {
    id: "security",
    title: "Security policy",
    level: "recommended",
    weight: 8,
    advice: "Add SECURITY.md with a private vulnerability-reporting path.",
    files: ["SECURITY.md", ".github/SECURITY.md"],
  },
  {
    id: "ci",
    title: "Continuous integration",
    level: "recommended",
    weight: 10,
    advice: "Add a CI workflow that runs the project's automated checks.",
    glob: ".github/workflows",
    extensions: [".yml", ".yaml"],
  },
  {
    id: "tests",
    title: "Automated tests",
    level: "recommended",
    weight: 10,
    advice: "Add automated tests and document how contributors can run them.",
    directories: ["test", "tests", "__tests__", "spec"],
  },
  {
    id: "issue-templates",
    title: "Issue templates",
    level: "optional",
    weight: 5,
    advice: "Add issue forms or templates to collect reproducible reports.",
    directories: [".github/ISSUE_TEMPLATE"],
  },
  {
    id: "pull-request-template",
    title: "Pull request template",
    level: "optional",
    weight: 4,
    advice: "Add a pull request template with testing and documentation prompts.",
    files: [
      ".github/PULL_REQUEST_TEMPLATE.md",
      "PULL_REQUEST_TEMPLATE.md",
      "docs/PULL_REQUEST_TEMPLATE.md",
    ],
  },
  {
    id: "changelog",
    title: "Changelog",
    level: "optional",
    weight: 4,
    advice: "Add a changelog when you begin publishing releases.",
    files: ["CHANGELOG.md", "CHANGES.md", "HISTORY.md"],
  },
  {
    id: "gitignore",
    title: "Ignored generated files",
    level: "optional",
    weight: 5,
    advice: "Add .gitignore so generated files and local secrets are not committed.",
    files: [".gitignore"],
  },
];

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function hasAnyFile(root, files = []) {
  for (const file of files) {
    if (await exists(join(root, file))) {
      return file;
    }
  }
  return null;
}

async function hasAnyDirectory(root, directories = []) {
  for (const directory of directories) {
    try {
      if ((await stat(join(root, directory))).isDirectory()) {
        return directory;
      }
    } catch {
      // Keep looking.
    }
  }
  return null;
}

async function hasMatchingFile(root, directory, extensions) {
  const { readdir } = await import("node:fs/promises");
  try {
    const entries = await readdir(join(root, directory), { withFileTypes: true });
    const match = entries.find(
      (entry) =>
        entry.isFile() && extensions.some((extension) => entry.name.endsWith(extension)),
    );
    return match ? `${directory}/${match.name}` : null;
  } catch {
    return null;
  }
}

async function runCheck(root, check) {
  let evidence = null;
  if (check.files) evidence = await hasAnyFile(root, check.files);
  if (!evidence && check.directories) {
    evidence = await hasAnyDirectory(root, check.directories);
  }
  if (!evidence && check.glob) {
    evidence = await hasMatchingFile(root, check.glob, check.extensions);
  }

  return {
    id: check.id,
    title: check.title,
    level: check.level,
    weight: check.weight,
    passed: Boolean(evidence),
    evidence,
    advice: check.advice,
  };
}

async function inspectPackageMetadata(root) {
  const packagePath = join(root, "package.json");
  if (!(await exists(packagePath))) return null;

  try {
    const pkg = JSON.parse(await readFile(packagePath, "utf8"));
    const fields = ["description", "license", "repository", "bugs", "homepage"];
    const missing = fields.filter((field) => !pkg[field]);
    return {
      present: fields.filter((field) => pkg[field]),
      missing,
      complete: missing.length === 0,
    };
  } catch {
    return { present: [], missing: [], complete: false, invalid: true };
  }
}

function grade(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

export async function auditRepository(root) {
  const rootStat = await stat(root).catch(() => null);
  if (!rootStat?.isDirectory()) {
    throw new Error(`Repository path does not exist or is not a directory: ${root}`);
  }

  const results = await Promise.all(CHECKS.map((check) => runCheck(root, check)));
  const earned = results
    .filter((result) => result.passed)
    .reduce((sum, result) => sum + result.weight, 0);
  const available = results.reduce((sum, result) => sum + result.weight, 0);
  const score = Math.round((earned / available) * 100);
  const requiredFailed = results.filter(
    (result) => result.level === "required" && !result.passed,
  ).length;

  return {
    schemaVersion: 1,
    repository: {
      name: basename(root),
      path: root,
    },
    summary: {
      score,
      grade: grade(score),
      passed: results.filter((result) => result.passed).length,
      failed: results.filter((result) => !result.passed).length,
      requiredFailed,
    },
    checks: results,
    packageMetadata: await inspectPackageMetadata(root),
  };
}
