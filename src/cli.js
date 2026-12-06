#!/usr/bin/env node
import path from "node:path";
import { auditProject, formatReport } from "./audit.js";

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
  console.log(`Node Project Doctor

Usage:
  node-project-doctor [directory] [--json] [--strict]

Options:
  --json     Print machine-readable JSON.
  --strict   Exit with code 1 when warnings are found.
  --help     Show this help message.

Checks package metadata, Node.js engine declaration, scripts, lockfiles,
.gitignore coverage, README, and license presence.
`);
  process.exit(0);
}

const json = args.includes("--json");
const strict = args.includes("--strict");
const positional = args.filter((arg) => !arg.startsWith("-"));
const target = path.resolve(positional[0] ?? process.cwd());
const report = auditProject(target);

console.log(json ? JSON.stringify(report, null, 2) : formatReport(report));

if (report.summary.errors > 0 || (strict && report.summary.warnings > 0)) {
  process.exitCode = 1;
}
