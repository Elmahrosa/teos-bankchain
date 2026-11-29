# Changelog

All notable changes to TEOS BankChain will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - 2026-11-29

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
