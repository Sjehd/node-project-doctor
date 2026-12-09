# Node Project Doctor

A small, zero-dependency command-line tool that checks common Node.js project configuration problems before they become confusing setup or contribution issues.

It checks package metadata, the declared Node.js engine range, useful npm scripts, conflicting or missing lockfiles, basic `.gitignore` coverage, and the presence of a README and license.

## Requirements

- Node.js 20 or newer
- No runtime dependencies

## Run without installing

From this repository:

```sh
node src/cli.js
node src/cli.js ./path/to/project
node src/cli.js --json
node src/cli.js --strict
```

## Install locally

```sh
npm install
npm link
node-project-doctor
```

## Options

| Option | Description |
| --- | --- |
| `[directory]` | Directory to inspect; defaults to the current directory. |
| `--json` | Print a JSON report for scripts and CI integrations. |
| `--strict` | Exit with status 1 when warnings are present. |
| `--help` | Show usage information. |

The normal exit status is 1 when errors are found and 0 otherwise. With `--strict`, warnings also produce exit status 1.

## Example output

```text
Node Project Doctor — example-app
/home/user/example-app

[WARNING] NODE_ENGINE_UNDECLARED: The supported Node.js version is not declared.
  Fix: Add an engines.node range, for example ">=20".

Summary: 0 error(s), 1 warning(s), 0 info item(s).
```

## Checks and limitations

This tool performs lightweight, local configuration checks. It does **not** install packages, contact registries, inspect Git history, determine whether secrets were committed, or replace dependency vulnerability scanners. A clean report is not a security certification.

Malformed `package.json` diagnostics use a generic message and never echo parser excerpts or file contents, which may contain private values.

Lockfile detection is intentionally conservative: it reports multiple competing package-manager lockfiles but does not decide which package manager a project should use. npm-shrinkwrap.json takes precedence over package-lock.json, so that pair is not reported as a conflict.

## Development

```sh
npm test
npm run check
```

Contributions should include a focused test for changed behavior. Please open an issue before proposing large or breaking changes.

## License

MIT. See [LICENSE](LICENSE).
