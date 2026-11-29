# Founder Access

This document describes the founder access flow as it is implemented in this repository.

## Required server configuration

- `FOUNDER_PI_USERNAME` and `FOUNDER_PI_UID`: the Pi identity allowed to unlock founder access.
- `FOUNDER_PIN_HASH`: the configured PIN value/hash described by name only in `.env.example`. If it is not set, PIN login fails closed: the login API reports `pinConfigured: false`, `POST /api/auth/founder-login` returns a clear 401 error, and the server logs one startup warning. There is no client-driven "claim PIN" flow.
- `SESSION_SECRET`: required to sign the founder cookie. Without it `POST /api/auth/founder-login` returns 500 and middleware rejects founder cookies.

## Implemented flow

1. The user authenticates with Pi. `POST /api/pi/auth` verifies the Pi access token against the Pi API (`GET /v2/me`) unless sandbox test mode is explicitly requested, upserts the Pi profile, and sets a signed `teos_pi_session` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, 24 hours). The Pi access token stays in that server-issued cookie; it is not written to `localStorage`.
2. `/founder-login` calls `GET /api/auth/founder-login` to learn whether a Pi session exists, whether the Pi identity matches the founder identity, and whether a PIN is configured.
3. `POST /api/auth/founder-login` accepts `method: "pin"` with a six-digit `pin`, or `method: "pi_tx"` with `paymentId` and `txid`. The handler:
   - rejects bodies containing `email`, `password`, `username` or `provider: "google"` with 400;
   - applies an in-memory rate limit by client IP **before** reading the body (5 attempts per 15 minutes, `429` with `Retry-After: 900`);
   - verifies the `teos_pi_session` cookie and returns 401 if it is missing or invalid;
   - compares the Pi UID and username with `FOUNDER_PI_UID` / `FOUNDER_PI_USERNAME`; a mismatch returns 403 and writes an `audit_trail` entry;
   - for `pin`, requires exactly six digits and verifies them against `FOUNDER_PIN_HASH` with a constant-time comparison (scrypt `salt:derived` format preferred);
   - for `pi_tx`, requires both fields; if `PI_API_KEY` is configured it queries the Pi API and requires amount >= 0.001 Pi and a matching `user_uid`;
   - writes an `audit_trail` row and sets the `founder_session` cookie.
4. The `founder_session` cookie contains a base64url payload `{ "role": "founder", "exp": <absolute expiry in ms> }` and an HMAC-SHA256 signature over that payload using `SESSION_SECRET`. Attributes: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, `Max-Age=28800` (8 hours).
5. `middleware.ts` verifies the cookie signature, role and expiry on every request to `/founder-dashboard/:path*` and the founder-only API prefixes. A missing, malformed, tampered or expired cookie redirects a page request to `/founder-login` and returns 401 for an API request. The public `/api/auth/founder-login` endpoint is not guarded by this middleware.

The JSON response on success contains `success`, `redirectUrl`, `deviceFingerprint`, `mfaVerified` and `method`. `deviceFingerprint` and `mfaVerified` are informational response fields; they do not add a separate authentication factor.

## Limits

- The rate limit is a per-process in-memory map. It resets on restart, is not shared between server instances or workers, and only prunes old entries once the map exceeds 1,000 IPs. The client IP comes from `x-forwarded-for` or `x-real-ip`, so its accuracy depends on the upstream proxy configuration.
- Sessions are stateless cookies with no server-side revocation list. They remain valid until expiry; changing `SESSION_SECRET` invalidates all existing sessions.
- If `SESSION_SECRET` is unset, Pi session cookies fall back to a per-process ephemeral signing secret, so they stop verifying after a restart or in another worker. The founder login route does not use that fallback.
- Sandbox test mode (`NEXT_PUBLIC_PI_SANDBOX=true` together with a `sandboxTest` request field) accepts a client-supplied Pi uid/username without calling the Pi API. It must not be enabled in production.
- When `PI_API_KEY` is unset, the `pi_tx` path skips the remote payment check and accepts any non-empty `paymentId` and `txid`. Use the PIN path unless that key is configured.
- The direct-value form of `FOUNDER_PIN_HASH` means the six-character PIN itself is stored in the environment; use the scrypt `salt:derived` form instead.
- Cookie security attributes are set by the application; HTTPS termination and HSTS enforcement depend on the deployment. `next.config.mjs` emits an HSTS response header.
- Role/permission tables in `lib/auth.ts` and `shared/auth/rbac.ts` are used for UI gating. They are not a server-side authorization boundary; the middleware cookie check is the founder route guard.
