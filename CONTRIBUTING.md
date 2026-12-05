# Contributing

Thanks for helping out! Bug reports, ideas and pull requests are welcome.

## Setup

```bash
npm ci
npm run test:watch
npm run demo:dev     # interactive playground on http://localhost:5173, uses src/ directly
```

Node 20.19 or newer is required.

## Before opening a pull request

```bash
npm run lint:check
npm run format:check
npm run typecheck
npm run test:coverage   # fails below 90% lines/branches/functions/statements
npm run build
```

- Add or update tests for every behaviour change.
- Keep the public API typed: no `any`, no `@ts-ignore`.
- Keep the package dependency-free at runtime (`vue` is the only peer).
- Use [Conventional Commits](https://www.conventionalcommits.org/) for commit
  messages and add a line to `CHANGELOG.md` under an "Unreleased" heading.

## Releasing (maintainers)

1. Bump `version` in `package.json` and move the changelog entries under the
   new version.
2. Commit, then tag `vX.Y.Z` and push the tag. The release workflow verifies
   the tag, runs the checks and publishes to npm with provenance.
