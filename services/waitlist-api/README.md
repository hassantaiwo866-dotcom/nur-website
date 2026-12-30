# Nūr Waitlist API (local/test implementation)

Status: **IMPLEMENTED LOCALLY / TESTED LOCALLY / NOT DEPLOYED / NOT PUBLICLY OPERATIONAL**

Minimal, privacy-conscious waitlist backend for the Nūr website. Stores only the data required for consented early-access email updates.

## What it does
- `POST /api/waitlist/subscribe` — validates email + explicit consent (400 invalid email/missing consent/malformed JSON, 413 oversized body), stores minimal record, issues a single-use hashed verification token, sends a verification email via configured provider. Returns a generic 202 response to prevent enumeration.
- `GET /api/waitlist/verify?token=...`, `GET /api/waitlist/unsubscribe?token=...`, `GET /api/waitlist/delete?token=...` — **validation and explicit-action confirmation page only; no state change on GET.** Token validity/expiry is checked and a POST form is shown.
- `POST /api/waitlist/verify?token=...`, `POST /api/waitlist/unsubscribe?token=...`, `POST /api/waitlist/delete?token=...` — revalidates the token and performs the action atomically in a single SQLite transaction (`BEGIN IMMEDIATE`): consume token + update/delete contact. Repeated submissions cannot repeat the action.
- `GET /health` (and `/api/health`) — lightweight health check (process up + DB reachable).
- `GET /api/waitlist/status` — operational status (no secrets).
- `GET /api/admin/exports/verified` — server-to-server admin export (requires `ADMIN_API_KEY`); returns verified + consented contacts only with minimum fields (`email`, `consent_timestamp`, `policy_version`, `verified_at`) and no CORS headers. Never exposed to browser JS.

## Security/privacy defaults
- **Fail-closed registration:** `WAITLIST_REGISTRATION_ENABLED` defaults to disabled; only the exact string `true` enables POST subscriptions. Disabled requests return 503 before rate limiting, body parsing, SQLite writes, token creation or email delivery. `/api/waitlist/status` reports `registrationEnabled`; service health is independent. Render Blueprint explicitly sets the value to `false`.
- No raw email verification/unsubscribe/delete tokens stored (SHA-256 hash only); tokens expire and are single-use. Invalidated tokens cannot be reused.
- Generic subscribe responses (no email enumeration).
- Server-authoritative consent: server generates `consent_timestamp` and enforces configured `POLICY_VERSION`; client-supplied values are ignored.
- Re-subscription requires fresh explicit consent + a new email verification: all old active tokens are invalidated and the contact safely resets to `pending_verification`. Unsubscribed contacts are never silently updated without fresh consent.
- Verified contacts do not receive duplicate verification emails on repeated submit.
- A single active verification token is maintained for pending contacts (older tokens invalidated on resubmit).
- Confirmation pages send `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a restrictive CSP (`default-src 'none'`). No raw tokens in external resources or third-party requests; no third-party resources on confirmation pages.
- Numeric env vars (`PORT`, `TOKEN_TTL_HOURS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_MAX_ENTRIES`, `EMAIL_TIMEOUT_MS`) and absolute HTTP/HTTPS URL vars (`APP_BASE_URL`, `WAITLIST_API_BASE_URL`; rejects malformed URLs, unsupported schemes, missing hostnames, embedded usernames/passwords) validated at startup (fail fast without exposing secret values); internal exceptions/DB details never leaked in responses or logs.
- Admin key compared in constant time using SHA-256 digests (`crypto.timingSafeEqual`), including for different-length inputs. Missing/invalid credentials return 401; no credentials or email addresses are logged.
- Bounded **process-local in-memory** IP rate limiting (single-instance assumption; expired-entry pruning, capacity cap `RATE_LIMIT_MAX_ENTRIES`, active-window preservation; not shared between instances and resets on restart). **Not distributed production protection**; platform WAF / shared rate limiting / monitoring is still required.
- CORS allowlist based on configured website origin(s). `TRUST_PROXY=false` by default: `X-Forwarded-For` is ignored entirely. With `TRUST_PROXY=true`, only a syntactically valid first-hop IP is accepted; malformed values fall back to the socket peer. Enable proxy trust only after verifying the real hosting proxy overwrites `X-Forwarded-For` and blocks direct origin access.
- Minimal data: normalized email, consent metadata, verification/subscription status, timestamps.
- No analytics, no extra personal fields.
- Secrets are read from environment variables only; never logged.

## Run locally (test mode, no real email sending)
```powershell
cd services/waitlist-api
$env:DB_PATH='./data/waitlist.sqlite'
$env:APP_BASE_URL='http://127.0.0.1:4321'
$env:WAITLIST_API_BASE_URL='http://127.0.0.1:8787'
$env:EMAIL_PROVIDER='file' # writes .json emails to ./data/outbox
$env:ADMIN_API_KEY='change-me-local-only'
npm run migrate
npm start
```

## Environment variables
- `PORT` (default 8787; `0` allowed for ephemeral local/test binding)
- `HOST` (default `0.0.0.0` for hosting platforms; local OK)
- `DB_PATH` (SQLite path; **must point to persistent disk in hosted environments**)
- `APP_BASE_URL` (website base URL used in page links)
- `WAITLIST_API_BASE_URL` (public API base URL used in email links)
- `CORS_ALLOWED_ORIGINS` (comma-separated allowed browser origins)
- `EMAIL_PROVIDER` = `file` | `console` | `resend` (default `file`)
- `EMAIL_OUTBOX_DIR` (file provider only)
- `RESEND_API_KEY` (Resend provider; secret, owner-provided)
- `EMAIL_FROM` (Resend provider; approved sender identity)
- `EMAIL_TIMEOUT_MS` (default 10000, validated 100–120000)
- `ADMIN_API_KEY` (required for admin export)
- `POLICY_VERSION` (default `2026-12-23`, server-enforced)
- `RATE_LIMIT_WINDOW_MS` (default 900000)
- `RATE_LIMIT_MAX` (default 10)
- `RATE_LIMIT_MAX_ENTRIES` (default 10000; maximum stored IP buckets; expired pruned / oldest active evicted at capacity)
- `TOKEN_TTL_HOURS` (default 48; verification token lifetime)
- `WAITLIST_REGISTRATION_ENABLED` (default `false`; enable only for an owner-approved private test or later approved activation, after the required privacy/security gates)
- `TRUST_PROXY` (default `false`; `true` **only** after verifying the real hosting proxy overwrites `X-Forwarded-For` and blocks direct origin access. Render proxy behavior is **not verified**. When `true`, a syntactically valid first-hop IP is used; malformed values fall back to the socket peer. With `false`, `X-Forwarded-For` is ignored so spoofed headers cannot bypass rate limits.)

## Render preparation (no deploy performed)
- **Service type:** single Node.js Web Service (not serverless).
- **Start command:** `npm start`
- **Build command:** none required (no dependencies). If using Render's default, `npm install` is harmless.
- **Health check path:** `/health`
- **Persistent disk required for SQLite:** mount a disk and set `DB_PATH` to a path on that disk (example: `/var/data/waitlist.sqlite`). Do **not** use ephemeral filesystem paths for production data.
- **Single-instance assumption:** SQLite + in-memory rate limiting are configured for one instance. Do not scale to multiple instances without a shared DB/rate-limit store. Rate limits reset on every restart and are not shared; additional production abuse protection (WAF/shared limiter/monitoring) must be configured before public launch.
- **Migrations:** run automatically on server startup (`migrate(db)`); `npm run migrate` is also available.
- **No secrets/hardcoded URLs:** all environment-specific values come from env vars.

### Backup / restore (owner responsibility)
- Backup: stop or quiesce writes where possible, then copy the SQLite DB file from the persistent disk (and WAL/SHM files if present).
- Restore: place the DB file on the persistent disk, set `DB_PATH`, restart service.
- Retention/deletion: **provisional, awaiting owner/privacy approval** — `npm run cleanup` (`src/cleanup.js`, or `cleanupExpiredData(db)`) is a manual, idempotent, transactional cleanup with no automatic scheduler. It deletes `pending_verification` contacts older than a provisional 30 days and expired/consumed tokens; it always preserves verified contacts, unsubscribed records, and active valid tokens (including the unsubscribed contact's delete token). Emails and tokens are never logged. No legally approved retention period has been invented; approve the policy before scheduling anything.

## Resend preparation (no emails sent / not verified)
- `EMAIL_PROVIDER=resend` uses Resend HTTPS API (`POST https://api.resend.com/emails`).
- Requires owner-provided `RESEND_API_KEY` and approved `EMAIL_FROM`.
- API failures/timeouts return safe `503 delivery_unavailable` to clients; server logs contain only provider/code (no secrets, no email body/token).
- **Not verified against real Resend delivery** in this task (no real emails sent; mocked tests only, which do not verify inbox delivery).

## Local verification results (final)
- `node --test services/waitlist-api/test/*.test.js` — PASS: 42 tests, 42 passed, 0 failed, 0 skipped (exit 0); includes real concurrent token-consumption, genuine retry after controlled email failure, proxy modes/malformed headers, bounded rate-limiter cleanup/capacity, URL env validation, AbortSignal-aware email timeout, and idempotent/rollback retention cleanup tests.
- `npm.cmd run build` (website) — PASS: 5 pages built; Vite chunk-size warning only (exit 0).
- `git diff --check` — PASS (exit 0; pre-existing LF→CRLF notices only).
- Real Resend delivery, Render hosting/persistent disk, and proxy `X-Forwarded-For` behavior remain **unverified**; mocked tests do not verify delivery.

## Not production/public-launch ready without owner approval/config
- Real Render deployment with persistent disk + HTTPS.
- Real Resend (or approved provider) credentials and verified sender domain/DNS.
- Privacy notice/legal basis, retention schedule, deletion workflow approval.
- Production CORS/domain config, WAF/shared rate limiting, monitoring/alerting.
- Real-provider end-to-end test (test mailbox only) before any public activation.
- Set `PUBLIC_WAITLIST_ENDPOINT` on website only after approved deployment + verification.
