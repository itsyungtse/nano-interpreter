# nano-interpreter

A terminal-based AI agent that can execute code on your machine.

## Development

```bash
pnpm dev        # run the app
pnpm lint       # lint
pnpm fmt        # format
```

## Testing

Run command: `pnpm test`
Test directory: `src/__tests__/`
Framework: vitest (via vite-plus)

See [TESTING.md](TESTING.md) for full details.

### Test expectations

- 100% test coverage is the goal — tests make vibe coding safe
- When writing new functions, write a corresponding test
- When fixing a bug, write a regression test
- When adding error handling, write a test that triggers the error
- When adding a conditional (if/else, switch), write tests for BOTH paths
- Never commit code that makes existing tests fail
