import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { auditProject, formatReport } from "../src/audit.js";

function fixture(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "node-project-doctor-"));
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(root, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  return root;
}

test("reports a missing package.json", () => {
  const root = fixture();
  try {
    const report = auditProject(root);
    assert.equal(report.summary.errors, 1);
    assert.equal(report.findings[0].code, "PACKAGE_JSON_MISSING");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("reports invalid package JSON without throwing", () => {
  const root = fixture({ "package.json": "{ invalid" });
  try {
    const report = auditProject(root);
    assert.equal(report.findings[0].code, "PACKAGE_JSON_INVALID");
    assert.equal(report.findings[0].message, "package.json is not valid JSON.");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("does not echo malformed package contents in reports", () => {
  const secret = "private-token-value-987";
  const root = fixture({ "package.json": '{"token":"' + secret + '" invalid}' });
  try {
    const report = auditProject(root);
    assert.doesNotMatch(JSON.stringify(report), /private-token-value-987/);
    assert.doesNotMatch(formatReport(report), /private-token-value-987/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("passes a minimally healthy package configuration", () => {
  const root = fixture({
    "package.json": JSON.stringify({ name: "sample-app", version: "1.2.3", engines: { node: ">=20" }, scripts: { test: "node --test", start: "node index.js" } }),
    ".gitignore": "node_modules/\n.env\n",
    "README.md": "# Sample",
    "LICENSE": "MIT",
    "package-lock.json": "{}"
  });
  try {
    const report = auditProject(root);
    assert.deepEqual(report.summary, { errors: 0, warnings: 0, info: 0 });
    assert.equal(report.findings.length, 0);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("detects multiple lockfiles and missing secret exclusions", () => {
  const root = fixture({
    "package.json": JSON.stringify({ name: "sample", version: "1.0.0", engines: { node: ">=20" }, scripts: { test: "node --test" }, dependencies: { example: "^1.0.0" } }),
    ".gitignore": "node_modules/\n",
    "package-lock.json": "{}",
    "pnpm-lock.yaml": "lockfileVersion: '9.0'"
  });
  try {
    const codes = auditProject(root).findings.map((item) => item.code);
    assert.ok(codes.includes("MULTIPLE_LOCKFILES"));
    assert.ok(codes.includes("ENV_FILE_NOT_IGNORED"));
    assert.ok(codes.includes("README_MISSING"));
    assert.ok(codes.includes("LICENSE_MISSING"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("formats a readable report", () => {
  const root = fixture();
  try {
    const output = formatReport(auditProject(root));
    assert.match(output, /Node Project Doctor/);
    assert.match(output, /Summary:/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("does not treat npm-shrinkwrap and package-lock as competing lockfiles", () => {
  const root = fixture({
    "package.json": JSON.stringify({ name: "sample", version: "1.0.0", engines: { node: ">=20" }, scripts: { test: "node --test" }, dependencies: { example: "^1.0.0" } }),
    ".gitignore": "node_modules/\\n.env\\n",
    "package-lock.json": "{}",
    "npm-shrinkwrap.json": "{}"
  });
  try {
    const codes = auditProject(root).findings.map((item) => item.code);
    assert.ok(!codes.includes("MULTIPLE_LOCKFILES"));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
