# API Authentication Coverage

This document lists every API route in this repository and its authentication status as implemented in code. It is a description of the current tree, not a certification.

## Enforcement mechanisms

- **Founder session**: `verifyFounderSession` in `lib/founder-session.ts` checks the HMAC-signed `founder_session` cookie, role and expiry. `middleware.ts` requires it for `/founder-dashboard/*` and the founder-only API prefixes; some routes also check it again.
- **Pi session**: `verifyPiSessionCookie` in `lib/pi-auth-session.ts` checks the HMAC-signed `teos_pi_session` cookie and expiry. `SESSION_SECRET` is required; if it is missing, no cookie can be issued or accepted.
- **Pi access token**: `POST /api/pi/auth` and `POST /api/pi/verify` verify the token with the Pi API (`GET /v2/me`). The unverified sandbox shortcut is disabled in production builds.
- **Developer quota**: `checkDeveloperApiQuota` in `lib/api-sandbox.ts` is only a rate limiter. It is **not authentication**, and an absent `x-api-key` header falls back to a built-in anonymous identifier.
- **Backend request auth**: `verify_request` in `backend/core/security.py` accepts either the caller's `Authorization: Bearer <JWT>` (validated with `SECRET_KEY`) or the server proxy's `X-API-Key` plus trusted identity headers. Several compliance routes additionally require a role from the authenticated claims.
- **Server proxy**: `app/api/backend/[...path]/route.ts` requires a founder or Pi session, then calls the backend with the server-only `BACKEND_API_KEY` and sets `X-Authenticated-User-Id` / `X-Authenticated-Role` from that verified session. Client-supplied identity and key headers are discarded. Only an explicit path/method allowlist is reachable, with a request body limit and upstream timeout. The browser client no longer sends API keys.
- **Ownership**: ledger routes scope accounts/transactions to the authenticated `sub`; Pi payment creation stamps that `sub` into payment metadata and reads reject payments owned by another user. FX reference-data routes have no per-user resource.

## Next.js API routes (`app/api/**/route.ts`)

| Route | Methods | Status | Basis |
| --- | --- | --- | --- |
| `/api/ai/advisor` | POST | **Enforces auth** | `middleware.ts` requires a founder or Pi session; forwards personal financial context to Gemini. |
| `/api/ai/chat` | POST | **Enforces auth** | Same middleware guard; user context is sent to Gemini. |
| `/api/ai/compliance-insights` | POST | **Enforces auth** | Same middleware guard; AML/KYC data is sent to Gemini. |
| `/api/ai/loan-score` | POST | **Enforces auth** | Same middleware guard; credit/personal data is sent to Gemini. |
| `/api/ai/treasury` | POST | **Enforces auth** | Same middleware guard; treasury/AML data is sent to Gemini. |
| `/api/audit/unauthorized` | POST | **Enforces auth** | Same middleware guard; writes `audit_trail`. |
| `/api/auth/founder-login` | GET | **Intentionally public** | Auth status discovery. Verifies a Pi cookie when present. |
| `/api/auth/founder-login` | POST | **Enforces auth** | Pi session + Pi identity match + PIN or Pi payment check; 5 attempts/IP/15 min. |
| `/api/auth/founder-logout` | POST | **Intentionally public** | Clears the founder cookie; performs no privileged read or write. |
| `/api/backend/[...path]` | GET, POST (allowlisted paths only) | **Enforces auth** | Route checks founder or Pi session, injects `BACKEND_API_KEY` and verified identity headers, enforces path/method allowlist, 64 KB body limit and upstream timeout. |
| `/api/docs` | GET | **Intentionally public** | Static OpenAPI document. |
| `/api/founder/agents` | GET, POST | **Enforces auth** | `middleware.ts` plus `verifyFounderSession` in the route; POST changes roles. |
| `/api/founder/session` | GET | **Enforces auth** | `middleware.ts` plus `verifyFounderSession` in the route. |
| `/api/health` | GET | **Intentionally public** | Static liveness response with no data. |
| `/api/pi/auth` | POST | **Enforces auth** | Verifies the Pi access token unless non-production sandbox mode is explicitly requested. |
| `/api/pi/complete-payment` | POST | **Enforces auth** | `middleware.ts` requires a founder or Pi session; Pi API key stays server-side. |
| `/api/pi/logout` | POST | **Intentionally public** | Clears session cookies. |
| `/api/pi/pay` | GET, POST | **Enforces auth** | `middleware.ts` requires a founder or Pi session; developer quota check remains in the route. |
| `/api/pi/rate` | GET | **Intentionally public** | Public exchange-rate feed; quota check computes limits only. |
| `/api/pi/session` | GET | **Intentionally public** | Reports auth status; verifies cookies when present. |
| `/api/pi/status` | GET | **Intentionally public** | Gateway status; quota check applies. |
| `/api/pi/swap` | POST | **Enforces auth** | `middleware.ts` requires a founder or Pi session; quota check remains in the route. |
| `/api/pi/verify` | POST | **Enforces auth** | Verifies the Pi access token with the Pi API. |
| `/api/settlement/confirm` | POST | **Enforces auth** | `middleware.ts` requires a founder or Pi session; mutates settlement state. |
| `/api/settlement/initiate` | POST | **Enforces auth** | Same guard; writes a settlement record. |
| `/api/settlement/status` | GET | **Enforces auth** | Same guard; returns recipient and settlement details. |
| `/api/v1/compliance/audit-log` | GET, POST | **Enforces auth** | Same guard; reads/writes audit entries. |
| `/api/v1/compliance/check` | POST | **Enforces auth** | Same guard; mock compliance decisioning. |
| `/api/v1/fx/quote` | POST | **Intentionally public** | Non-authoritative mock quote; no state or personal data. |
| `/api/v1/fx/rates` | GET | **Intentionally public** | Static reference rates. |
| `/api/v1/health` | GET | **Intentionally public** | Static liveness response. |
| `/api/v1/ledger` | GET, POST | **Enforces auth** | Same guard; ledger balances and mock mutations. |
| `/api/v1/ledger/[accountId]` | GET | **Enforces auth** | Same guard; per-account balances and entries. |
| `/api/v1/support/tickets` | GET, POST | **Enforces auth** | Same guard; personal ticket contents. |

Routes under the founder-only prefixes `/api/admin/founder`, `/api/v1/founder`, `/api/v1/analytics`, `/api/v1/treasury`, `/api/v1/sanctions` and `/api/v1/system` are guarded by `middleware.ts`, but no route files exist for them in this tree.

There are no `/api/wallet/*` or `/api/rpc` routes in this repository. The wallet UI (`components/views/wallets-view.tsx`) uses `/api/v1/fx/rates`; no JSON-RPC endpoint is implemented.

## Backend routes (`backend/main.py`)

`backend/main.py` registers WAF, rate-limit and CORS middleware, then includes the routers below.

| Route | Methods | Status | Basis |
| --- | --- | --- | --- |
| `/` | GET | **Intentionally public** | Static service status. |
| `/health` | GET | **Intentionally public** | Liveness response; also exempt from rate limiting. |
| `/api/v1/ledger/accounts` | POST | **Enforces auth + ownership** | `Depends(verify_request)`; a supplied `user_id` that differs from `sub` is rejected with 403. |
| `/api/v1/ledger/accounts/{account_id}` | GET | **Enforces auth + ownership** | `Depends(verify_request)`; other users' accounts return 404. |
| `/api/v1/ledger/accounts` | GET | **Enforces auth + ownership** | `Depends(verify_request)`; scoped by `current_user["sub"]`. |
| `/api/v1/ledger/transactions` | POST | **Enforces auth + ownership** | `Depends(verify_request)`; the target account must belong to `sub`, otherwise 404. |
| `/api/v1/compliance/audit-log` | POST | **Enforces auth** | `Depends(verify_request)`; no role check. Entries are appended to a real SHA-256 hash chain. |
| `/api/v1/compliance/audit-logs` | GET | **Enforces auth + role check** | `bank_admin` or `compliance_officer`. |
| `/api/v1/compliance/audit-logs/export` | POST | **Enforces auth + role check** | `bank_admin` or `compliance_officer`. |
| `/api/v1/compliance/audit-logs/verify-chain` | GET | **Enforces auth + role check** | `bank_admin` or `compliance_officer`; recomputes hashes and links from the genesis hash. |
| `/api/v1/compliance/alerts` | GET | **Enforces auth + role check** | `bank_admin` or `compliance_officer`. |
| `/api/v1/compliance/alerts/{alert_id}/resolve` | POST | **Enforces auth + role check** | `bank_admin` or `compliance_officer`. |
| `/api/v1/compliance/sanctions/screen` | POST | **Enforces auth + role check** | `bank_admin`, `compliance_officer` or `operations`. |
| `/api/v1/payments/pi/create` | POST | **Enforces auth + ownership** | `Depends(verify_request)`; server stamps `sub` into payment metadata. |
| `/api/v1/payments/pi/{payment_id}` | GET | **Enforces auth + ownership** | `Depends(verify_request)`; payments without a matching metadata owner return 404. |
| `/api/v1/payments/fx/rates` | GET | **Enforces auth** | `Depends(verify_request)`; market data, no per-user resource. |
| `/api/v1/payments/fx/convert` | POST | **Enforces auth** | `Depends(verify_request)`; no per-user account resource. |
| `/ws/notifications` | WebSocket | **Enforces auth** | JWT in the `token` query parameter; notifications are delivered only to the matching user's sockets. |

`backend/api/support.py` declares `/api/v1/support/*` endpoints but is **not registered** in `backend/main.py`; its imports reference helpers that do not exist in `backend/core/security.py`, so it cannot run as-is. It is dead code with no reachable route.

## Known limitations

- Middleware authentication relies on the deployment's matcher configuration. Each route's own checks are documented above; some Next.js routes rely solely on `middleware.ts`.
- Ownership checks use the authenticated `sub` from either a JWT or the proxy's trusted identity headers. A JWT must contain a correct `sub`; the proxy derives one from a verified session (founder sessions require `FOUNDER_PI_UID`). Roles on Next.js routes are still only coarsely separated into founder vs. other authenticated sessions.
- The backend rate limiter is in-memory and per process; it resets on restart and is not shared between workers.
- `checkDeveloperApiQuota` is a quota counter, not authentication.
