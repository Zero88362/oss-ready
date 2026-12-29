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
  {
    id: "dependency-updates",
    title: "Automated dependency updates",
    level: "recommended",
    weight: 6,
    advice:
      "Add Dependabot (.github/dependabot.yml) or Renovate (renovate.json) so dependency and security updates arrive as reviewable pull requests.",
    files: [
      ".github/dependabot.yml",
      ".github/dependabot.yaml",
      "renovate.json",
      "renovate.json5",
      ".renovaterc",
      ".renovaterc.json",
      ".github/renovate.json",
    ],
  },
  {
    id: "codeowners",
    title: "Code owners",
    level: "optional",
    weight: 4,
    advice:
      "Add a CODEOWNERS file so pull requests automatically request review from the people responsible for each area.",
    files: [".github/CODEOWNERS", "CODEOWNERS", "docs/CODEOWNERS"],
  },
  {
    id: "support",
    title: "Support guide",
    level: "optional",
    weight: 4,
    advice:
      "Add SUPPORT.md explaining where users should ask questions and what information to include.",
    files: ["SUPPORT.md", ".github/SUPPORT.md", "docs/SUPPORT.md"],
  },
  {
    id: "funding",
    title: "Funding links",
    level: "optional",
    weight: 3,
    advice:
      "Add .github/FUNDING.yml if the project accepts sponsorships, so supporters can find how to contribute financially.",
    files: [".github/FUNDING.yml", ".github/FUNDING.yaml"],
  },
  {
    id: "editorconfig",
    title: "Editor configuration",
    level: "optional",
    weight: 3,
    advice:
      "Add .editorconfig so contributors' editors share indentation, line endings, and charset settings.",
    files: [".editorconfig"],
  },
  {
    id: "release-notes",
    title: "Release notes configuration",
    level: "optional",
    weight: 3,
    advice:
      "Add .github/release.yml to categorize automatically generated GitHub release notes, or document your release process.",
    files: [".github/release.yml", ".github/release.yaml"],
  },
  {
    id: "package-metadata",
    title: "Package metadata",
    level: "recommended",
    weight: 6,
    advice:
      "Complete package.json metadata (description, license, repository, bugs, homepage, engines, keywords) so registries and users can identify and support the package.",
    // Only scored when the repository actually ships an npm package.
    requiresFile: "package.json",
    packageMetadata: true,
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

async function runCheck(root, check, packageMetadata) {
  const base = {
    id: check.id,
    title: check.title,
    level: check.level,
    weight: check.weight,
    advice: check.advice,
  };

  // Conditional checks (e.g. npm metadata) only count toward the score
  // when the repository has the file they apply to.
  if (check.requiresFile && !(await exists(join(root, check.requiresFile)))) {
    return { ...base, applicable: false, passed: false, evidence: null };
  }

  if (check.packageMetadata) {
    const complete = Boolean(packageMetadata?.complete);
    return {
      ...base,
      applicable: true,
      passed: complete,
      evidence: complete
        ? "package.json"
        : packageMetadata?.invalid
          ? "package.json is not valid JSON"
          : `package.json missing: ${(packageMetadata?.missing ?? []).join(", ")}`,
    };
  }

  let evidence = null;
  if (check.files) evidence = await hasAnyFile(root, check.files);
  if (!evidence && check.directories) {
    evidence = await hasAnyDirectory(root, check.directories);
  }
  if (!evidence && check.glob) {
    evidence = await hasMatchingFile(root, check.glob, check.extensions);
  }

  return { ...base, applicable: true, passed: Boolean(evidence), evidence };
}

async function inspectPackageMetadata(root) {
  const packagePath = join(root, "package.json");
  if (!(await exists(packagePath))) return null;

  try {
    const pkg = JSON.parse(await readFile(packagePath, "utf8"));
    const fields = [
      "description",
      "license",
      "repository",
      "bugs",
      "homepage",
      "engines",
      "keywords",
    ];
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

  const packageMetadata = await inspectPackageMetadata(root);
  const results = await Promise.all(
    CHECKS.map((check) => runCheck(root, check, packageMetadata)),
  );
  const applicable = results.filter((result) => result.applicable);
  const earned = applicable
    .filter((result) => result.passed)
    .reduce((sum, result) => sum + result.weight, 0);
  const available = applicable.reduce((sum, result) => sum + result.weight, 0);
  const score = available === 0 ? 0 : Math.round((earned / available) * 100);
  const requiredFailed = applicable.filter(
    (result) => result.level === "required" && !result.passed,
  ).length;

  return {
    schemaVersion: 2,
    repository: {
      name: basename(root),
      path: root,
    },
    summary: {
      score,
      grade: grade(score),
      passed: applicable.filter((result) => result.passed).length,
      failed: applicable.filter((result) => !result.passed).length,
      notApplicable: results.length - applicable.length,
      requiredFailed,
    },
    checks: results,
    packageMetadata,
  };
}
