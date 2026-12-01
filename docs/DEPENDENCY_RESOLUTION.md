# Dependency resolution policy

This repository has no tracked `.npmrc` and no `legacy-peer-deps` setting as of
the `fix/hardening-4` branch. Dependencies are resolved with npm's normal peer
dependency checks.

## Exceptions

There are currently **no** legacy-peer-deps exceptions to document. A clean
`npm install --dry-run --no-audit --no-fund` completes without peer conflicts,
so the setting is not needed and should not be reintroduced.

## Pins and protected versions

- `geist` is pinned to the exact installed version, `1.9.2`, instead of `latest`.
- `next` (`16.4.6`) and `zod` (`4.6.7`) are intentionally left unchanged.
- `@solana/web3.js` is not a dependency of this package, so there is no version
  to change here. It must not be added or bumped as part of this hardening work.

If a future dependency introduces a genuine peer conflict, record the package,
the conflicting range, and the reason for any exception in this file before
using a peer-resolution override.
