# Changelog

## 1.1.1

- Treat npm-shrinkwrap.json as taking precedence over package-lock.json instead of reporting the pair as competing package managers.
- Prevent JSON parser diagnostics from echoing malformed package.json contents.
- Add a regression test proving private text is absent from JSON and human-readable reports.
- Document the diagnostic privacy guarantee.

## 1.1.0

- Added a stable package export and npm CLI metadata.
- Added a prepublish check so tests and syntax validation run before publishing.
- Expanded CI to test supported Node.js versions across Linux, Windows, and macOS.
- Added a package-content check that does not publish to the registry.

## 1.0.0

- Initial release of the zero-dependency project configuration auditor.
- Added human-readable and JSON reports.
- Added strict mode for CI use.
- Added automated tests and GitHub Actions CI.
