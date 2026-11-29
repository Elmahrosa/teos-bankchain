# Changelog

All notable changes to TEOS BankChain will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - 2026-11-29

### hardening-3 follow-up

- `app/api/backend/[...path]/route.ts`: the proxy now authenticates to the backend in a way the backend actually accepts. It sends the server-only `BACKEND_API_KEY` plus `X-Authenticated-User-Id` / `X-Authenticated-Role` derived from a verified Pi session (or a founder session with `FOUNDER_PI_UID`); client-supplied key/identity headers are discarded. Added a strict path/method allowlist, a 64 KB body limit, an upstream timeout (`BACKEND_TIMEOUT_MS`, default 8 s) and a 502/504 split for upstream failures. `tests/backend-proxy.test.mjs` proves a real proxied HTTP call and exercises the allowlist, header stripping, size limit and timeout.
- `backend/core/security.py`: added `verify_request`, which accepts either a user's JWT (`Authorization: Bearer`) or the proxy key plus trusted identity headers (constant-time key comparison, role validation). Ledger, compliance and payment routers now use it; `verify_token` remains JWT-only for other callers.
- Backend ownership: account creation cannot target another `user_id`, account and transaction reads/writes are scoped to the authenticated subject (other users' resources return 404), Pi payments are stamped with a server-controlled owner in metadata and reads reject mismatched owners. FX reference routes remain authenticated but have no per-user resource. Added `backend/tests/test_ownership.py`, `backend/tests/test_request_auth.py` and `npm run test:backend`.
- Backend audit chain: `backend/compliance/audit_log.py` now hashes each entry as SHA-256(previous hash + canonical entry content) from a genesis hash, recomputes every link in `verify-chain`, and no longer calls the nonexistent `sign_message`. The retired `signature` column is nullable and no longer exported. Added `backend/tests/test_audit_chain.py`.
- Removed fabricated `prev_hash` / `entry_hash` values from all Next.js `audit_trail` writes, including `app/api/pi/auth/route.ts`; those rows are now plain audit records. `docs/SECURITY.md` no longer claims they form a chain.
- `tsconfig.json`: root type-check is scoped to the Next app by excluding the separate `mobile/` and `frontend/web/` sources; fixed a `HeadersInit` typing issue in `frontend/web/lib/api-client.ts`. `typescript.ignoreBuildErrors` is now `false` and `npx tsc --noEmit` passes. The mobile sources still have standalone type errors from missing Capacitor/crypto-js dependencies; they are not part of this build.
- Fixed pre-existing backend import blockers found while adding tests: the SQLAlchemy `metadata` column was renamed to `metadata_json` (DB column unchanged), and missing `OFAC_API_URL`, `EU_SANCTIONS_URL` and `SENTRY_DSN` settings were added with disabled/default values. `import backend.main` now succeeds after installing the pinned requirements.
- Fixed a flaky founder-cookie test that tampered with the last base64url character, where unused padding bits could leave the signature unchanged.
- Updated `docs/API_AUTH_COVERAGE.md` and `docs/SECURITY.md` to match the code. Verified: `npm test` 25/25, `npm run test:backend` 11 passed, `npx tsc --noEmit` clean, `npm run build` passes, `npm audit` 0 vulnerabilities.

### hardening-3

- `lib/quantum-crypto.ts`: removed the hard-coded fallback key and the optional explicit-secret parameters. `ENCRYPTION_MASTER_KEY` is now mandatory on the server; encryption and decryption throw with a clear error when it is absent. Added `tests/quantum-crypto.test.mjs`.
- `lib/pi-auth-session.ts`: removed the ephemeral fallback signing secret. Issuing a Pi cookie throws when `SESSION_SECRET` is missing, and verification rejects every cookie. Added `tests/pi-auth-session.test.mjs`.
- `middleware.ts`: sensitive API paths (AI, audit, settlement, ledger, compliance, support tickets and Pi pay/swap/complete-payment) now require a founder session or a verified Pi session. Added `tests/api-auth.test.mjs` and the full route-by-route matrix in `docs/API_AUTH_COVERAGE.md`.
- `app/api/pi/auth/route.ts`: the unverified sandbox identity shortcut is rejected in production builds.
- `backend/api/websocket.py`: `/ws/notifications` now requires a JWT in the `token` query parameter and delivers notifications only to sockets authenticated for that user.
- Removed `NEXT_PUBLIC_API_KEY` from `.env.example` and `lib/api-client.ts`. Added `app/api/backend/[...path]/route.ts`: an authenticated server proxy that injects server-only `BACKEND_API_URL` / `BACKEND_API_KEY`.
- `backend/main.py`: registered `WAFMiddleware` and `RateLimitMiddleware` alongside CORS; both now return JSON responses instead of raising exceptions from middleware.
- `backend/core/config.py`: `ENVIRONMENT` defaults to `production`; `ALLOWED_ORIGINS` defaults to an empty list with no localhost entry. `backend/observability/logging.py` uses the same production default.
- Upgraded `next` to `16.4.6` and `zod` to `4.6.7`; updated `bun.lock`. Fixed Next 16 build breaks: removed the unsupported `eslint` config key, declared `turbopack: {}`, removed UTF-8 BOMs from `tsconfig.json` and `teos-manifest.json`, and accepted Next's tsconfig updates (`jsx: react-jsx`, generated types include). `npm audit` now reports 0 vulnerabilities.
- `docs/SECURITY.md`: updated implemented controls and known gaps to match this code. `npm test` passes 20/20; `npm run build` passes.
- Known limitations left unchanged: React 18 and the `middleware.ts` file convention are deprecated in Next 16; `lib/banking-store.ts` still calls field encryption from browser code, so that demo card path fails closed until moved behind a server route; `backend/api/support.py` remains unregistered dead code; the backend import check could not be completed locally because `python-jose` is not installed in this environment.

### Earlier hardening

- `app/founder-login/page.tsx`: removed all reads of `data.token` / `data.user` and all `localStorage` writes; the page now only redirects to `data.redirectUrl`, and the username placeholder no longer reveals a founder username.
- Added `lib/founder-session.ts`: shared HMAC-SHA256 signing/verification of the `founder_session` cookie using Web Crypto, with constant-time signature comparison, role check, and expiry check.
- Added `middleware.ts`: verifies the signed cookie server-side and guards `/founder-dashboard` (redirect to `/founder-login`) and all founder-only API route prefixes (401). The public founder-login endpoint is not guarded.
- `app/api/auth/founder-login/route.ts`: added an in-memory limit of 5 attempts per IP per 15 minutes (429 with `Retry-After`) and switched cookie signing to the shared helper.
- `app/login/page.tsx`: removed the founder shortcut based on Pi username or wallet address and its `localStorage` writes; normal Pi/demo logins always go to `/dashboard`.
- `app/founder-dashboard/page.tsx`: removed client-side `localStorage`/RBAC access gating so access depends only on the server-verified cookie.
- Rewrote `docs/FOUNDER_ACCESS.md` to describe the implemented flow and removed the founder username from it.
- Added `tests/founder-access.test.mjs` and an `npm test` script covering missing, malformed, tampered, expired, and valid cookies on `/founder-dashboard` plus 401 for a guarded API route.
- `lib/pi-profiles.ts`: removed the runtime PIN-claim path. `isFounderPinConfigured()` now depends only on `FOUNDER_PIN_HASH`; when it is absent, PIN verification fails closed with a clear error and one startup warning is logged (no values printed).
- `.env.example`: documented `FOUNDER_PIN_HASH` by name only, with a note that no value should be committed.
- Rewrote `docs/FOUNDER_ACCESS.md` to cover only the implemented Pi identity + PIN flow, signed httpOnly cookies, middleware guard, in-memory rate limit and their limits.
- `backend/core/config.py`: `DEBUG` now defaults to `False`; `SECRET_KEY` and `DATABASE_URL` are required environment values with no insecure defaults, and startup aborts with field names only if they are missing or empty.
- Rewrote `docs/SECURITY.md` to remove unimplemented claims and list only implemented controls plus known gaps.
- Ran `npm audit` and `npm audit fix` (without `--force`). Safe in-range transitive updates were applied; no tracked manifest changes were needed.
- Remaining `npm audit` findings (3 total: 1 moderate, 2 high), all requiring breaking major upgrades that `npm audit fix` does not apply:
  - `postcss` `<=8.5.22` (high, bundled under `next`) and the resulting `next` advisory `9.3.4-canary.0 - 16.3.0-preview.10` (moderate). Fix requires `next@16.4.6`, a breaking change.
  - `zod` `<4.6.6` (high, direct dependency `3.25.67`). Fix requires `zod@4.6.7`, a breaking change.
- `app/api/auth/founder-login/route.ts` and `components/views/founder-login-view.tsx`: removed all `claimPin` handling. The API now only verifies a submitted PIN, and the login view no longer offers a first-run claim.
- `lib/pi-profiles.ts`: `FOUNDER_PIN_HASH` must be a scrypt hash in `salt:derived` format. Plain PINs and malformed values are rejected with a clear error, and `isFounderPinConfigured()` is true only for a valid hash. Added tests for missing, plain, malformed and valid values.
- `docs/FOUNDER_ACCESS.md` and `docs/SECURITY.md`: documented the strict hash format and the in-memory, per-process rate limit (`attemptsByIp`: 5 attempts per IP per 15 minutes, no persistence or sharing between workers).
- Corrected historical release notes below so they describe only code that exists in this repository.

## [1.0.0] - 2025-12-02

Corrected: entries describing capabilities that are not implemented were removed. The items below describe code present in the current tree.

### Present in the current tree
- Dashboard views for founders, clients, compliance, administration and end users.
- Gemini-backed AI assistant API routes with English, Arabic and Indonesian prompts, plus the chat UI.
- In-memory support ticket API and in-memory demo transaction/settlement store.
- Terms of Service and Privacy Policy pages and documentation under `docs/`.
- Pi sign-in endpoint that verifies a Pi access token and issues a signed httpOnly session cookie.
- Signed Pi session cookie with HMAC-SHA256 verification and a 24-hour expiry.
- `audit_trail` writes for Pi login, unauthorized founder attempts and founder unlocks.
- AES-256-GCM envelope encryption helper used for a stored card-number field in the demo store.

## [0.9.0] - 2025-11-30

### Added
- Initial demo version
- Basic dashboard layouts
- Demo authentication

### Note
- The demo login and the in-memory demo data store still exist in the current tree.

---

For detailed changes, see the [commit history](https://github.com/Elmahrosa/Bankchain/commits).
