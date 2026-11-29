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

## [1.0.0] - 2025-12-02

### Added
- Production-ready authentication system with MFA support
- Real KYC/AML integration with document verification
- Virtual and physical card issuance system
- Real payment processing (bank transfers, card transactions)
- Pi Network wallet integration with KYC verification
- Founder Dashboard with business analytics
- Client Dashboard for end-users
- Compliance dashboard with audit trails
- AI chat assistant with multi-language support (English/Arabic)
- Support ticket system with SLA tracking
- Terms of Service and Privacy Policy
- Comprehensive documentation

### Security
- End-to-end encryption for sensitive data
- Multi-factor authentication (TOTP, biometric)
- Session management with timeout
- HTTPS enforcement
- Sanctions screening integration
- Audit logging for all critical operations

### Compliance
- KYC/AML workflows
- ISO-20022 transaction standards
- GDPR and regional data protection compliance
- Regulatory reporting capabilities
- Transparent audit trails

## [0.9.0] - 2025-11-30

### Added
- Initial demo version
- Basic dashboard layouts
- Demo authentication

### Removed
- Demo mode completely removed in v1.0.0

---

For detailed changes, see the [commit history](https://github.com/Elmahrosa/Bankchain/commits).
