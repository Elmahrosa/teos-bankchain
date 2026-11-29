# TEOS Bankchain Security Documentation

This document lists the security controls that are actually implemented in this repository. This is a description of code, not a certification or a compliance claim. Deployment-level responsibilities are listed under [Known gaps](#known-gaps).

## Implemented controls

### Pi identity and sessions

- `POST /api/pi/auth` requires a Pi access token and verifies it with `GET https://api.minepi.com/v2/me` before creating a session. Requests carrying `email`, `password` or `provider: "google"` are rejected.
- A successful Pi login sets a signed `teos_pi_session` cookie with `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` and a 24-hour lifetime. The Pi access token is carried in that server-issued cookie, not in `localStorage`.
- `lib/pi-auth-session.ts` signs the cookie payload with HMAC-SHA256 and verifies the signature with a constant-time byte comparison, then validates the payload shape and expiry. `SESSION_SECRET` is required: issuing a cookie throws without it, and verification rejects every cookie. There is no generated fallback secret.

### Founder access

- Founder login requires a verified Pi session whose uid and username match `FOUNDER_PI_UID` and `FOUNDER_PI_USERNAME`; mismatches are written to `audit_trail` and return 403.
- PIN login requires exactly six digits checked against `FOUNDER_PIN_HASH`, which must be a scrypt `salt:derived` hash in the server environment. If it is missing or in another format, login fails closed with a clear error and a one-time startup warning; the runtime "claim PIN" path has been removed.
- `SESSION_SECRET` is required to issue and verify the founder and Pi cookies. Without it the login route returns 500 and the middleware rejects founder and Pi sessions.
- The optional `pi_tx` method requires a `paymentId` and `txid`; when `PI_API_KEY` is set, the route asks the Pi API for the payment and checks the amount and owning uid.
- `founder_session` is an HMAC-SHA256 signed cookie containing `{ role: "founder", exp }`, verified with constant-time comparison and an expiry/role check. Attributes: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, 8-hour lifetime.
- `middleware.ts` checks that cookie before allowing `/founder-dashboard/:path*` (otherwise redirect to `/founder-login`) and the founder-only API prefixes (otherwise 401). The login endpoint itself is deliberately outside that guard.
- `middleware.ts` also requires a founder session or a verified Pi session on the sensitive API prefixes (`/api/ai`, `/api/audit/unauthorized`, `/api/settlement`, `/api/v1/ledger`, `/api/v1/compliance`, `/api/v1/support/tickets`) and on `/api/pi/pay`, `/api/pi/swap` and `/api/pi/complete-payment`. The complete route-by-route matrix is in `docs/API_AUTH_COVERAGE.md`.
- `POST /api/auth/founder-login` applies an in-memory limit of 5 attempts per client IP per 15 minutes and answers `429` with `Retry-After: 900`.

### Backend configuration

- `backend/core/config.py` defaults `DEBUG` to `False` and `ENVIRONMENT` to `production`. `SECRET_KEY` and `DATABASE_URL` are required environment values with no fallback values; startup aborts with a field-name-only error if either is missing or empty. `ALLOWED_ORIGINS` defaults to an empty list; there is no localhost default. `BACKEND_API_KEY` is empty by default, which disables proxy-key authentication until it is configured on both sides.
- `backend/main.py` registers `WAFMiddleware` and `RateLimitMiddleware` in addition to `CORSMiddleware`, which restricts browser origins to the configured `ALLOWED_ORIGINS`.

### Application-level data protections and logging

- `lib/pi-profiles.ts` can hash a PIN with scrypt and a random 16-byte salt; comparison uses a constant-time byte check.
- `lib/quantum-crypto.ts` provides AES-256-GCM envelope encryption, used by `lib/banking-store.ts` for a stored card-number field. There is no hard-coded fallback key: `ENCRYPTION_MASTER_KEY` must be set on the server or encryption/decryption throws.
- `app/api/backend/[...path]/route.ts` is an authenticated server proxy with an explicit path/method allowlist, a 64 KB request body limit and an 8-second upstream timeout (configurable via `BACKEND_TIMEOUT_MS`). It injects `BACKEND_API_KEY` and identity headers derived from a verified session; browser code no longer sends an API key. `backend/core/security.py::verify_request` accepts that key plus trusted identity headers, or a user's own JWT. See `docs/API_AUTH_COVERAGE.md` for the full route-by-route auth matrix.
- Backend ledger and Pi payment routes scope reads and writes to the authenticated user: accounts and transactions must belong to the caller, and payment ownership is stored in server-controlled metadata.
- Backend audit entries form a SHA-256 hash chain: each hash covers the previous entry's hash plus canonical entry content, and `verify-chain` recomputes every link. The old `signature` column is retired and no longer populated.
- Pi authentication, unauthorized founder attempts and successful founder unlocks write records to the `audit_trail` table via `lib/supabase-bridge.ts`. Those Next.js rows no longer contain fabricated `prev_hash` / `entry_hash` values.
- `next.config.mjs` sets `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-XSS-Protection` and `Strict-Transport-Security` response headers for all routes.

## Known gaps

These are limitations of the current code; they are not implemented controls.

- `backend/security/waf.py` and `backend/security/rate_limiter.py` are now registered in `backend/main.py`, but the WAF is a simple regex/user-agent filter and the limiter is in-memory; this is not a full WAF, and `backend/security/secrets_manager.py` remains unused. No network isolation or platform-level traffic mitigation is configured here.
- The backend rate limiter is a per-process in-memory sliding window (1000 requests/minute by default, tighter on auth/transaction/compliance prefixes); it resets on restart, is not shared between workers, and trusts the client address. The founder-login limit (5/IP/15 minutes) is also in-memory and uses `x-forwarded-for` / `x-real-ip`.
- Founder unlock is Pi identity plus a PIN (or the optional payment check). There is no separate second-factor enrollment, external identity provider integration, or session revocation list; the `mfaVerified` field in the login response is informational only.
- HTTPS termination is not enforced in application code. HSTS is emitted by Next.js and the backend WAF adds a restrictive Content-Security-Policy header, but both depend on correct deployment configuration.
- If `SESSION_SECRET` is rotated, existing Pi and founder cookies stop verifying; there is no key-id or rotation mechanism. Without the variable, session endpoints fail closed.
- Sandbox test mode (`NEXT_PUBLIC_PI_SANDBOX=true` with a `sandboxTest` request field) accepts a client-supplied Pi uid/username without calling the Pi API, but it is rejected in production builds.
- When `PI_API_KEY` is unset, the `pi_tx` path skips the remote payment check and accepts any non-empty `paymentId` and `txid`.
- A plain value in `FOUNDER_PIN_HASH` is no longer accepted; deployments must generate a scrypt `salt:derived` hash before enabling PIN login.
- `lib/quantum-crypto.ts` now requires `ENCRYPTION_MASTER_KEY` on the server; there is no in-code fallback. `lib/banking-store.ts` calls the encryption helper from browser code, so that demo card-creation path fails closed until it is moved behind a server route. No key-management service is wired in.
- Role and permission tables in `lib/auth.ts` and `shared/auth/rbac.ts` are used for UI gating. Backend compliance endpoints check roles from JWT claims or trusted proxy headers, but the Next.js middleware only distinguishes founder sessions from other authenticated Pi sessions; it does not enforce per-role authorization on individual Next.js routes.
- Next.js `audit_trail` rows are plain records; only the backend `audit_logs` table has a verified hash chain. There is no cross-system chain joining them.
- The proxy trusts identity headers only when the server API key is valid, but the backend cannot distinguish JWT roles from proxy roles beyond the `role` claim/header. Per-role authorization is enforced on backend compliance routes only.
- The root TypeScript configuration excludes `mobile/` and `frontend/web/`, which are separate app sources with their own dependency sets; their standalone type errors are not checked by the root `tsc --noEmit`.
- This repository has no automated SAST, secret-scanning or container-scanning workflow, and no automated dependency-update pipeline. After the Next.js 16 and Zod 4 upgrades, `npm audit` reports 0 vulnerabilities.
