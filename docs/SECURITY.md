# TEOS Bankchain Security Documentation

This document lists the security controls that are actually implemented in this repository. This is a description of code, not a certification or a compliance claim. Deployment-level responsibilities are listed under [Known gaps](#known-gaps).

## Implemented controls

### Pi identity and sessions

- `POST /api/pi/auth` requires a Pi access token and verifies it with `GET https://api.minepi.com/v2/me` before creating a session. Requests carrying `email`, `password` or `provider: "google"` are rejected.
- A successful Pi login sets a signed `teos_pi_session` cookie with `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` and a 24-hour lifetime. The Pi access token is carried in that server-issued cookie, not in `localStorage`.
- `lib/pi-auth-session.ts` signs the cookie payload with HMAC-SHA256 and verifies the signature with a constant-time byte comparison, then validates the payload shape and expiry.

### Founder access

- Founder login requires a verified Pi session whose uid and username match `FOUNDER_PI_UID` and `FOUNDER_PI_USERNAME`; mismatches are written to `audit_trail` and return 403.
- PIN login requires exactly six digits checked against `FOUNDER_PIN_HASH`, which must be a scrypt `salt:derived` hash in the server environment. If it is missing or in another format, login fails closed with a clear error and a one-time startup warning; the runtime "claim PIN" path has been removed.
- `SESSION_SECRET` is required to issue and verify the founder cookie. Without it the login route returns 500 and the middleware rejects founder cookies.
- The optional `pi_tx` method requires a `paymentId` and `txid`; when `PI_API_KEY` is set, the route asks the Pi API for the payment and checks the amount and owning uid.
- `founder_session` is an HMAC-SHA256 signed cookie containing `{ role: "founder", exp }`, verified with constant-time comparison and an expiry/role check. Attributes: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, 8-hour lifetime.
- `middleware.ts` checks that cookie before allowing `/founder-dashboard/:path*` (otherwise redirect to `/founder-login`) and the founder-only API prefixes (otherwise 401). The login endpoint itself is deliberately outside that guard.
- `POST /api/auth/founder-login` applies an in-memory limit of 5 attempts per client IP per 15 minutes and answers `429` with `Retry-After: 900`.

### Backend configuration

- `backend/core/config.py` defaults `DEBUG` to `False`. `SECRET_KEY` and `DATABASE_URL` are required environment values with no fallback values; startup aborts with a field-name-only error if either is missing or empty.
- `backend/main.py` restricts browser origins to the `ALLOWED_ORIGINS` list via `CORSMiddleware`.

### Application-level data protections and logging

- `lib/pi-profiles.ts` can hash a PIN with scrypt and a random 16-byte salt; comparison uses a constant-time byte check.
- `lib/quantum-crypto.ts` provides AES-256-GCM envelope encryption, used by `lib/banking-store.ts` for a stored card-number field.
- Pi authentication, unauthorized founder attempts and successful founder unlocks write records to the `audit_trail` table via `lib/supabase-bridge.ts`.
- `next.config.mjs` sets `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-XSS-Protection` and `Strict-Transport-Security` response headers for all routes.

## Known gaps

These are limitations of the current code; they are not implemented controls.

- No request-filtering middleware, network isolation or platform-level traffic mitigation is configured in this repository. `backend/security/waf.py`, `backend/security/rate_limiter.py` and `backend/security/secrets_manager.py` exist but are not registered in `backend/main.py`; only CORS middleware is active there.
- The backend has no general rate limit. The 5-attempt limit applies only to `POST /api/auth/founder-login`, is held in one process's memory, resets on restart, is not shared between workers, and trusts `x-forwarded-for` / `x-real-ip` for the client address.
- Founder unlock is Pi identity plus a PIN (or the optional payment check). There is no separate second-factor enrollment, external identity provider integration, or session revocation list; the `mfaVerified` field in the login response is informational only.
- HTTPS termination is not enforced in application code. The HSTS header is emitted by Next.js, but its protection depends on the deployment terminating HTTPS correctly. No Content-Security-Policy header is configured.
- If `SESSION_SECRET` is unset, Pi cookies fall back to a per-process ephemeral signing secret and stop verifying after a restart or in another worker. The founder login route does not use that fallback.
- Sandbox test mode (`NEXT_PUBLIC_PI_SANDBOX=true` with a `sandboxTest` request field) accepts a client-supplied Pi uid/username without calling the Pi API. It must not be enabled in production.
- When `PI_API_KEY` is unset, the `pi_tx` path skips the remote payment check and accepts any non-empty `paymentId` and `txid`.
- A plain value in `FOUNDER_PIN_HASH` is no longer accepted; deployments must generate a scrypt `salt:derived` hash before enabling PIN login.
- `lib/quantum-crypto.ts` contains hard-coded fallback key material; a dedicated key-management service is not wired into the application.
- Role and permission tables in `lib/auth.ts` and `shared/auth/rbac.ts` are used for UI gating. Apart from the founder middleware, they are not enforced as server-side authorization on most routes.
- `audit_trail` rows currently use fixed `prev_hash` values and generated placeholder `entry_hash` values, so they do not form a tamper-evident chain.
- This repository has no automated SAST, secret-scanning or container-scanning workflow, and no automated dependency-update pipeline. `npm audit` findings that require major framework upgrades are recorded in `CHANGELOG.md`.
