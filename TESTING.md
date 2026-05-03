# Testing

100% test coverage is the key to great vibe coding. Tests let you move fast, trust your instincts, and ship with confidence — without them, vibe coding is just yolo coding. With tests, it's a superpower.

## Framework

**vitest** (via `vite-plus`) — fast, native ESM/TypeScript support, integrates with Vite config.

## Running Tests

```bash
pnpm test        # run all tests once
vp test          # same, via vite-plus CLI
```

## Test Structure

- `src/__tests__/` — unit tests for source modules

## Layers

- **Unit tests** — pure functions, utilities, theme tokens. No I/O, no TUI dependencies.
- **Integration tests** — not yet set up; add when testing agent+tool interactions.

## Conventions

- Test files: `src/__tests__/*.test.ts`
- Import from `vitest`: `describe`, `it`, `expect`
- Mock external dependencies (TUI, API calls) at the module boundary
- Never import secrets or API keys — use environment variables or test fixtures

## Expectations

- 100% coverage is the goal — tests make vibe coding safe
- When writing new functions, write a corresponding test
- When fixing a bug, write a regression test
- When adding error handling, write a test that triggers the error
- When adding a conditional (if/else), write tests for BOTH paths
- Never commit code that makes existing tests fail
