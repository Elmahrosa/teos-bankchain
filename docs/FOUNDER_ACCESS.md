# Founder Access

This document describes the founder access flow as it is implemented in this repository.

## How access works

1. `/founder-login` submits a username and password to `POST /api/auth/founder-login`.
2. The API compares the submitted credentials with `FOUNDER_USERNAME` and `FOUNDER_PASSWORD` from the server environment using a constant-time comparison.
3. On success the API signs a session and sets it in the `founder_session` cookie. The response body contains only `success` and `redirectUrl` (`/founder-dashboard`).
4. The browser redirects to `redirectUrl`. No token or founder user object is written to `localStorage`.
5. `middleware.ts` verifies the cookie before allowing `/founder-dashboard` or any founder-only API route.

## Session cookie

- Name: `founder_session`
- Value: `base64url(payload).base64url(HMAC-SHA256(payload, SESSION_SECRET))`
- Payload: `{ "role": "founder", "exp": <absolute expiry in milliseconds> }`
- Attributes: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`, `Max-Age=28800` (8 hours)

Verification uses the Web Crypto API (so it also runs in Edge middleware), compares all signature bytes in constant time, requires `role === "founder"`, and rejects sessions whose `exp` has passed. A missing, malformed, wrongly signed, expired, or non-founder cookie is rejected.

## Middleware behaviour

| Request | No / invalid cookie |
| --- | --- |
| `/founder-dashboard` and subpaths | Redirect to `/founder-login` |
| Founder-only API routes | `401 Unauthorized` JSON response |

Founder-only API path prefixes guarded by the middleware:

- `/api/founder/*`
- `/api/admin/founder/*`
- `/api/v1/founder/*`
- `/api/v1/analytics/*`
- `/api/v1/treasury/*`
- `/api/v1/sanctions/*`
- `/api/v1/system/*`

`POST /api/auth/founder-login` is deliberately public; it is the endpoint that issues the cookie. Regular user endpoints (for example `/api/health`, `/api/pi/verify`, and `/api/v1/ledger/*`) are not guarded by this middleware.

## Rate limiting

`/api/auth/founder-login` allows 5 attempts per IP per 15-minute window. Further attempts receive `429` with `Retry-After: 900`. The counter is an in-memory `Map` scoped to the server instance: it resets on restart and is not shared between instances. The client IP is taken from `x-forwarded-for` (first entry) or `x-real-ip`.

## Regular user login

`/login` never grants founder access from a Pi username or wallet address. Pi wallet and demo logins create only regular user sessions and redirect to `/dashboard`. Founder access comes only from the server-verified cookie described above. The founder dashboard itself does not use `localStorage` role data for access control.

## Configuration

Set these server-side environment variables (no values are included here):

- `FOUNDER_USERNAME`
- `FOUNDER_PASSWORD`
- `SESSION_SECRET`

If any of them is missing, the login endpoint returns `500` and the middleware treats every founder session as invalid.

## Current limitations

- There is no bcrypt/JWT layer, audit trail, Redis lockout, inactivity timeout, or MFA in this flow.
- The 8-hour session lifetime is absolute from login, not sliding.
- Because the cookie is `Secure`, it is only sent over HTTPS.
- The in-memory rate limit is per server instance.

---

**Last Updated**: 2026-11-29
