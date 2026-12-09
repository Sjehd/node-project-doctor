import fs from "node:fs";
import path from "node:path";

const LOCKFILES = ["package-lock.json", "npm-shrinkwrap.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb"];

function finding(severity, code, message, fix) {
  return { severity, code, message, ...(fix ? { fix } : {}) };
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

export function auditProject(projectPath = process.cwd()) {
  const root = path.resolve(projectPath);
  const findings = [];
  const packagePath = path.join(root, "package.json");
  const packageText = readText(packagePath);

  if (packageText === null) {
    return {
      projectPath: root,
      packageName: null,
      summary: { errors: 1, warnings: 0, info: 0 },
      findings: [finding("error", "PACKAGE_JSON_MISSING", "No package.json was found in this directory.", "Run npm init -y or move to the Node.js project root.")],
    };
  }

  let pkg;
  try {
    pkg = JSON.parse(packageText);
  } catch {
    // JSON parser messages can include excerpts of the file. Never echo package contents.
    return {
      projectPath: root,
      packageName: null,
      summary: { errors: 1, warnings: 0, info: 0 },
      findings: [finding("error", "PACKAGE_JSON_INVALID", "package.json is not valid JSON.", "Fix the JSON syntax and run the audit again.")],
    };
  }

  if (!pkg.name || typeof pkg.name !== "string") {
    findings.push(finding("warning", "PACKAGE_NAME_MISSING", "package.json has no valid package name.", "Add a descriptive, lowercase package name."));
  }

  if (!pkg.version || typeof pkg.version !== "string") {
    findings.push(finding("warning", "PACKAGE_VERSION_MISSING", "package.json has no version.", "Add a version such as 1.0.0."));
  } else if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(pkg.version)) {
    findings.push(finding("warning", "PACKAGE_VERSION_FORMAT", `The version "${pkg.version}" is not a standard semantic version.`, "Use MAJOR.MINOR.PATCH, for example 1.2.3."));
  }

  if (!pkg.engines?.node) {
    findings.push(finding("warning", "NODE_ENGINE_UNDECLARED", "The supported Node.js version is not declared.", 'Add an engines.node range, for example ">=20".'));
  }

  const scripts = pkg.scripts && typeof pkg.scripts === "object" ? pkg.scripts : {};
  if (!scripts.test) {
    findings.push(finding("warning", "TEST_SCRIPT_MISSING", "No test script is defined.", 'Add a "test" script so contributors and CI can run the test suite consistently.'));
  }
  if (!scripts.start && !pkg.bin) {
    findings.push(finding("info", "START_SCRIPT_MISSING", "No start script or CLI entry point is defined.", "Add a start script if this project is an application."));
  }

  const existingLockfiles = LOCKFILES.filter((name) => fs.existsSync(path.join(root, name)));
  // npm-shrinkwrap.json takes precedence over package-lock.json; they are not
  // competing package-manager lockfiles when both are present.
  const effectiveLockfiles = existingLockfiles.filter((name) =>
    !(name === "package-lock.json" && existingLockfiles.includes("npm-shrinkwrap.json")),
  );
  if (effectiveLockfiles.length > 1) {
    findings.push(finding("warning", "MULTIPLE_LOCKFILES", `Found multiple lockfiles: ${effectiveLockfiles.join(", ")}.`, "Keep the lockfile for the package manager the project actually uses."));
  } else if (effectiveLockfiles.length === 0 && (pkg.dependencies || pkg.devDependencies)) {
    findings.push(finding("info", "LOCKFILE_MISSING", "Dependencies are declared but no lockfile was found.", "Generate and commit the lockfile for your package manager."));
  }

  const gitignore = readText(path.join(root, ".gitignore"));
  if (gitignore === null) {
    findings.push(finding("warning", "GITIGNORE_MISSING", "No .gitignore file was found.", "Add a .gitignore that excludes dependencies, local secrets, and generated output."));
  } else {
    const ignored = new Set(gitignore.split(/\r?\n/).map((line) => line.trim()).filter(Boolean));
    if (![...ignored].some((entry) => entry === "node_modules" || entry === "node_modules/")) {
      findings.push(finding("warning", "NODE_MODULES_NOT_IGNORED", "The .gitignore does not exclude node_modules.", "Add node_modules/ to .gitignore."));
    }
    if (![...ignored].some((entry) => entry === ".env" || entry === ".env*" || entry === "*.env")) {
      findings.push(finding("warning", "ENV_FILE_NOT_IGNORED", "The .gitignore does not clearly exclude .env files.", "Add .env and, where appropriate, .env.* to .gitignore. Keep safe examples in .env.example."));
    }
  }

  if (!fs.existsSync(path.join(root, "README.md")) && !fs.existsSync(path.join(root, "README"))) {
    findings.push(finding("info", "README_MISSING", "No README was found at the project root.", "Add setup instructions, usage examples, and contribution guidance."));
  }

  if (!fs.existsSync(path.join(root, "LICENSE")) && !fs.existsSync(path.join(root, "LICENSE.md")) && !fs.existsSync(path.join(root, "LICENSE.txt"))) {
    findings.push(finding("warning", "LICENSE_MISSING", "No license file was found.", "Choose an appropriate license before inviting reuse or contributions."));
  }

  const summary = {
    errors: findings.filter((item) => item.severity === "error").length,
    warnings: findings.filter((item) => item.severity === "warning").length,
    info: findings.filter((item) => item.severity === "info").length,
  };

  return { projectPath: root, packageName: pkg.name ?? null, summary, findings };
}

export function formatReport(report) {
  const lines = [
    `Node Project Doctor — ${report.packageName ?? "unnamed project"}`,
    report.projectPath,
    "",
  ];

  if (report.findings.length === 0) {
    lines.push("No issues found. The basic project checks passed.");
  } else {
    for (const item of report.findings) {
      lines.push(`[${item.severity.toUpperCase()}] ${item.code}: ${item.message}`);
      if (item.fix) lines.push(`  Fix: ${item.fix}`);
    }
  }

  lines.push("", `Summary: ${report.summary.errors} error(s), ${report.summary.warnings} warning(s), ${report.summary.info} info item(s).`);
  return lines.join("\n");
}
