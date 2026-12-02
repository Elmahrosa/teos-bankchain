# Dependency resolution policy

This repository tracks an `.npmrc` at the repository root with
`legacy-peer-deps=true`. It comes from `main` and is required so that a clean
`npm ci` resolves the existing peer graph without failing.

## Exceptions

`legacy-peer-deps` is enabled for the whole project rather than per package. A
clean `npm ci` completes with it; removing it reintroduces peer conflicts in the
current dependency graph. Do not delete `.npmrc` as part of hardening changes.

## Pins and protected versions

- `geist` is pinned to the exact installed version, `1.9.2`, instead of `latest`.
- `next` (`16.4.6`) and `zod` (`4.6.7`) are intentionally left unchanged.
- `@solana/web3.js` (`^3.2.1`) and `@solana/spl-token` (`^0.4.15`) are real,
  required dependencies. They are imported by `lib/server-solana-spl.ts` and
  `lib/teos-contract.ts`, so they must not be removed or bumped as part of this
  hardening work unless every import is removed first.

If a future dependency introduces a genuine peer conflict, record the package,
the conflicting range, and the reason for any exception in this file before
using an additional peer-resolution override.
