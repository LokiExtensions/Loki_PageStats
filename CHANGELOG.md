# Changelog
All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 30 December 2026
### Added
- Page statistics are now opt-in: enable them per store view under Stores > Configuration > Advanced > Page Statistics (disabled by default)
- Refresh and dismiss buttons on the statistics box, usable with the keyboard
- All labels are translatable

### Changed
- BREAKING: The statistics box no longer appears after enabling the module; it must be enabled per store view in the configuration
- "DOM complete" now shows the real DOM complete time instead of DOM interactive
- "Event counts" now totals the recorded event occurrences instead of counting event types
- Sizes are shown in bytes (B) with a note that they are decoded sizes; sizes hidden by the browser are shown as unavailable instead of 0
- Statistics are measured once after the page has loaded instead of 10 ms after rendering, and the script and CSS are served as external files, so no inline code is needed under a strict Content Security Policy

### Fixed
- A browser without event counts, navigation timing or resource timing no longer blanks or breaks the other statistics; the affected value shows as unavailable

## [0.0.3] - 03 November 2026
### Fixed
- Remove PHP 8.1 support, add PHP 8.5 support

## [0.0.2] - 23 January 2026
### Fixed
- CI/CD fixes

## [0.0.1] - 26 September 2025
### Added
- Initial release
