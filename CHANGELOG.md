# Changelog

All notable changes to this project will be documented in this file.

## [1.0.1] - 2026-05-03

### Added

- Core agent with `execute_code` tool supporting osascript, python3, node, ruby, and bash
- Terminal UI using `@mariozechner/pi-tui` with streaming markdown rendering
- Real-time assistant response streaming with thinking spinner
- User confirmation dialog before executing any code snippet
- Code preview with truncation for long snippets (>10 lines)
- `/exit` and `exit` commands to cleanly shut down the agent
- Error logging to `error.log` for uncaught exceptions and unhandled rejections
- Centralized ANSI color theme with semantic tokens (`colors`, `markdownTheme`, `editorTheme`)
- `styledText` factory for creating styled TUI text components

### Changed

- Migrated toolchain to Vite+ (`vp` CLI) for unified lint, format, type-check, and test
- Switched model initialization to `getModel` for flexibility

### Fixed

- Language allowlist (`ALLOWED_LANGUAGES`) now correctly validated before showing confirmation dialog, preventing LLM-generated language values from bypassing the allowlist
- Confirmation dialog errors now block execution instead of granting it
- Removed unnecessary return statement after `process.exit()`

### Infrastructure

- Added vitest test framework (via vite-plus) with unit tests for theme and utils
- Added GitHub Actions CI pipeline running tests on every push and PR
- Added `CLAUDE.md`, `TESTING.md`, and `AGENTS.md` for project documentation
- Added VSCode settings for consistent formatting with oxc formatter
