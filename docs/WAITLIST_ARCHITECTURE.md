# Nūr Website — Waitlist Architecture & Implementation Status

**Status:** IMPLEMENTED LOCALLY / TESTED LOCALLY / NOT DEPLOYED / NOT PUBLICLY OPERATIONAL
**Date:** 2026-12-29
**Branch:** `feature/local-astro-integration`

## 1. Boundary (mandatory)
- Public early-access waitlist is **separate** from closed alpha.
- Closed alpha remains invite-only and app-side per `docs/CLOSED_ALPHA_ACCESS_SPEC.md`.
- This waitlist collects only email + explicit consent for launch/early-access updates (no app account, no closed-alpha acceptance).

## 2. What is implemented

### Website (`/waitlist/`)
- Email-only form with explicit consent checkbox (unchecked by default).
- Clear explanation of what joining means.
- Client-side validation (valid email, consent required).
- Submits JSON to `PUBLIC_WAITLIST_ENDPOINT` (HTTPS) only when configured.
- If endpoint is not configured, form does **not** collect/store/send data and shows a clear unavailable/configuration-pending message.
- Website does not claim that unsubscribed contacts are automatically re-subscribed; re-joining requires filling the form again with fresh explicit consent and email verification.
- No unnecessary personal fields.

### Backend reference implementation (`services/waitlist-api/`)
- Node.js (built-in `node:sqlite`, no new dependencies) API.
- Endpoints:
  - `POST /api/waitlist/subscribe` — validates email + explicit consent (400 invalid email/missing consent/malformed JSON, 413 oversized body, sane 8 KiB limit), stores minimal record, issues single-use hashed verification token, sends verification email. Generic 202 response prevents enumeration.
  - `GET /api/waitlist/verify?token=...`, `GET /api/waitlist/unsubscribe?token=...`, `GET /api/waitlist/delete?token=...` — **GET only validates the token and returns an explanatory confirmation page with an explicit POST form; GET never mutates state.**
  - `POST /api/waitlist/verify?token=...`, `POST /api/waitlist/unsubscribe?token=...`, `POST /api/waitlist/delete?token=...` — revalidates the token and performs the action atomically in a single SQLite `BEGIN IMMEDIATE` transaction (consume token + contact update/delete). Repeated submissions cannot repeat actions.
  - `GET /health` / `GET /api/health` — health check (process + DB reachable).
  - `GET /api/waitlist/status` — operational status (no secrets).
  - `GET /api/admin/exports/verified` — server-to-server Bearer-key admin export of verified, consented contacts only (fields: `email`, `consent_timestamp`, `policy_version`, `verified_at`); sends no CORS headers, so browser JS cannot read it.

### Email adapters
- `file` (default): writes JSON email payloads to local outbox for tests (no real sending).
- `console`: logs metadata only (local test; no addresses/tokens/secrets).
- `resend`: **prepared** adapter using Resend HTTPS API (`POST https://api.resend.com/emails`) with env-configured `RESEND_API_KEY` and `EMAIL_FROM`; timeout + safe error handling. **No real emails sent; mocked automated tests do not verify delivery.**
- `smtp`: intentionally not implemented (fails safely).

### Data model (SQLite migration in code)
`contacts`: `id, email_normalized (unique), consent, consent_timestamp, policy_version, source, status(pending_verification|verified|unsubscribed), verified_at, unsubscribed_at, created_at, updated_at`
`tokens`: `id, contact_id, purpose(verify|unsubscribe|delete), token_hash (unique SHA-256), expires_at, used_at, created_at`

### Privacy/security controls implemented
- Explicit consent required (`consent === true`); **server generates `consent_timestamp` and enforces configured `POLICY_VERSION`**; client-supplied values are ignored.
- Email normalised (trim/lowercase); basic email validation.
- No raw tokens stored (SHA-256 hash only). Tokens are expiring, single-use, and atomically consumed with their DB change.
- Unsubscribed contacts are never silently updated without fresh consent. **Re-subscription decision:** fresh explicit consent + new email verification; all old active tokens are invalidated and status safely resets to `pending_verification` with refreshed consent metadata.
- Verified contacts do not receive duplicate verification emails on duplicate submit.
- Pending contacts keep only one active verification token (older tokens invalidated on resubmit).
- Unsubscribe invalidates remaining verify/unsubscribe tokens but preserves the active delete token so data can still be erased afterwards; re-subscription invalidates all old tokens.
- Generic subscribe responses (no email enumeration).
- Confirmation pages send `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a restrictive CSP (`default-src 'none'`); no raw tokens in external resources or third-party requests and no third-party resources on confirmation pages.
- Numeric env vars (`PORT`, `TOKEN_TTL_HOURS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_MAX_ENTRIES`, `EMAIL_TIMEOUT_MS`) and absolute HTTP/HTTPS URL vars (`APP_BASE_URL`, `WAITLIST_API_BASE_URL`, rejecting malformed URLs, unsupported schemes, missing hostnames, and embedded usernames/passwords) validated at startup; internal exceptions/DB details never leaked in responses.
- Admin export uses constant-time key comparison over SHA-256 digests (`crypto.timingSafeEqual`, safe for different lengths), rejects missing/invalid keys (401), returns only the four minimum fields above, sends no CORS headers, and never logs credentials or email addresses.
- **Bounded, process-local in-memory** IP rate limiting (configurable window/max/max entries; expired entries pruned, oldest active entry evicted at capacity, active counters preserved). **Not shared between instances and resets on restart; not distributed production protection.** Render reference assumes one instance; production abuse protection (verified trusted proxy/WAF/shared limiter/monitoring) is still required.
- CORS allowlist based on configured app origin(s). `TRUST_PROXY=false` is the default in `render.yaml` and `.env.example`, so `X-Forwarded-For` is ignored entirely (spoofed headers cannot bypass rate limiting). When `TRUST_PROXY=true`, only a syntactically valid IP in the first `X-Forwarded-For` hop is used; malformed values fall back to the socket peer address. Enable `true` **only** after verifying on the real hosting platform that its proxy overwrites `X-Forwarded-For` and that direct origin access is blocked. **Render proxy behavior is NOT verified.**
- Correct branding (`Nūr`) in subjects, bodies, links, confirmation pages, messages, and errors.
- No analytics/tracking. No unnecessary personal data.
- Secrets/env files/runtime data/outbox ignored by git.

## 3. Render preparation (implemented in code/docs; not deployed)

**Target:** Render Node Web Service + persistent disk (SQLite).

- Start command: `npm start` (`node src/server.js`).
- Host/port: binds `HOST` (default `0.0.0.0`) and `PORT` (Render-provided).
- Health check: `/health` (also `/api/health`) returns 200 only when DB is reachable.
- Persistent DB path: `DB_PATH` env var (must be on Render persistent disk, e.g. `/var/data/waitlist.sqlite`). Ephemeral filesystem is **not suitable** for SQLite data.
- Startup/migration: DB directory created if needed; migrations run safely on startup (`CREATE TABLE IF NOT EXISTS` / indexes). `npm run migrate` also available.
- Single-instance assumption: SQLite + process-local in-memory rate limiter require one instance. Do not scale horizontally without shared DB/rate-limit store; rate limits reset on restart and are not shared. Extra production abuse protection still required.
- `TRUST_PROXY` verification: reference `render.yaml` sets `TRUST_PROXY=false` by default; keep it disabled until the real hosting proxy is verified to overwrite `X-Forwarded-For` and block direct origin access. Render proxy behavior is **not verified** here.
- No hardcoded production URLs/credentials/secrets.

### Backup / restore (owner responsibility)
- Backup: copy `DB_PATH` file (and WAL/SHM if present) from persistent disk during low/no write window.
- Restore: place DB file on persistent disk, set same `DB_PATH`, restart.
- Test restore before public launch. Define retention/deletion schedule per approved privacy policy.

### Provisional retention cleanup (manual; awaiting owner/privacy approval)
- Callable function `cleanupExpiredData(db, { now, pendingTtlDays })` in `services/waitlist-api/src/db.js` and manual CLI `npm run cleanup` (`src/cleanup.js`). **No automatic scheduler is installed.**
- **Provisional pending-contact retention: 30 days** since last update (`updated_at`), awaiting owner/privacy approval — not a legally approved period. Cleanup deletes expired stale `pending_verification` contacts (their tokens cascade-delete) and expired/consumed tokens, in a single `BEGIN IMMEDIATE` transaction; idempotent; returns aggregate counts only (no emails/tokens logged).
- Always preserves verified contacts, unsubscribed records (no unsubscribed purge until an approved retention period exists), and active valid tokens (including the delete token for unsubscribed contacts).

## 4. Resend preparation (implemented adapter; no sending / no real verification)

- Provider: Resend HTTPS API (no extra npm dependency).
- Required env: `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` (approved sender).
- Optional: `EMAIL_TIMEOUT_MS` (default 10000, validated).
- Failure handling: timeout/network/provider errors mapped to safe `delivery_unavailable` (503) response; logs exclude secrets/token/email body.
- Local tests use file/console adapters; Resend adapter has mocked automated tests only — **these do not verify real delivery**.
- **Requires real provider verification** with owner-approved test mailbox before any public activation.

## 5. Local verification (completed)

Executed (exact commands, final run):
- `node --test services/waitlist-api/test/*.test.js` — PASS (42/42, 0 failures)
- `npm.cmd run build` (website) — PASS (5 pages including 404; Vite chunk-size warning only)
- `git diff --check` — PASS

Verified locally:
- 400 for invalid email, missing/non-boolean consent, malformed/missing JSON fields; 413 for oversized body; startup failure on invalid numeric env vars (`PORT`, `TOKEN_TTL_HOURS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_MAX_ENTRIES`, `EMAIL_TIMEOUT_MS`) and invalid `APP_BASE_URL` / `WAITLIST_API_BASE_URL` (absolute HTTP/HTTPS only, no credentials or malformed hosts; valid localhost URLs accepted).
- GET on verify/unsubscribe/delete performs no state change, returns explanatory confirmation page with explicit POST action and security headers (`no-store`, `nosniff`, `no-referrer`, restrictive CSP, no third-party resources); old verify token on an unsubscribed contact shows no action form.
- POST revalidates token; single-use atomic transaction; repeated submissions cannot repeat actions; invalid/expired/invalidated tokens rejected.
- Server-authoritative consent timestamp and policy version; client values ignored.
- Re-subscription requires fresh explicit consent + verification; old active tokens invalidated; unsubscribed metadata not silently changed and cleared only on fresh consent.
- Pending contacts have only one active verification token; verified contacts get no duplicate verification emails.
- Unsubscribe preserves active delete token for later data erasure; delete cascades tokens; failed transactions roll back contact and token changes consistently.
- Admin export rejects missing/invalid/different-length keys with 401 (constant-time comparison); valid key returns only minimal verified+consented fields with no CORS headers.
- Rate limit blocks excessive subscribe attempts; bounded map prunes expired keys and evicts oldest active key at capacity while preserving active windows; `TRUST_PROXY=false` ignores spoofed/malformed `X-Forwarded-For`, `TRUST_PROXY=true` trusts only a syntactically valid first hop (malformed values fall back to socket IP); health check returns DB-ok; data persists across restart; controlled email failure returns safe 503 with consistent DB state and a genuine retry succeeds.
- Provisional retention cleanup tested for expiry, preservation of verified/unsubscribed/active tokens, transaction rollback, and idempotent repeated runs (no automatic scheduler).
- Concurrent POST requests with the same valid token: exactly one succeed, token cannot be reused, DB state remains consistent.
- Resend adapter: missing config fails fast; mocked request shape correct; provider failure and real `AbortController` timeout cancellation handled safely with a valid 100 ms timeout (strict `<100 ms` config validation retained; no real emails sent; mocked tests are not delivery verification).

Not verified:
- Real Resend delivery/inbox/spam/DNS (mocked tests are not delivery verification).
- Render deployment/persistent disk behavior on real service.
- Production HTTPS/CORS/domain/WAF/shared rate limiting/monitoring, `TRUST_PROXY` header behavior on real platform.
- Real end-to-end with approved provider (owner-only private test still required).

## 6. Environment/config

### Website (Astro)
- `SITE_URL` — approved production domain.
- `PUBLIC_WAITLIST_ENDPOINT` — approved HTTPS subscribe endpoint. **Leave unset until owner approves private/production activation.**

### Waitlist API
See `services/waitlist-api/.env.example`. Key vars: `HOST`, `PORT`, `DB_PATH`, `APP_BASE_URL`, `WAITLIST_API_BASE_URL`, `CORS_ALLOWED_ORIGINS`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_TIMEOUT_MS`, `ADMIN_API_KEY`, `POLICY_VERSION`, rate limit/token vars, `TRUST_PROXY`.

## 7. Owner approval / external dependencies before launch (blockers)
1. Owner approves Render deployment (or equivalent) with persistent disk and single instance.
2. Owner approves Resend account/sender domain/DNS and provides secrets (no activation performed here).
3. Owner approves privacy/legal text (controller/contact, retention, deletion, consent wording) and publishes policy.
4. Owner approves private test (test mailbox only) after deployment/config.
5. Real-provider E2E verified (subscribe -> GET confirmation -> POST verify -> GET confirmation -> POST unsubscribe/delete), plus failure handling checks.
6. Production CORS/domain/shared rate limiting/WAF/monitoring configured; real proxy `X-Forwarded-For` handling verified before enabling `TRUST_PROXY=true` (leave `false` otherwise); provisional 30-day pending-contact retention and any unsubscribed-record retention approved by owner/privacy.
7. Only after all above: owner may approve setting `PUBLIC_WAITLIST_ENDPOINT` and enabling public registration.

## 8. Costs (indicative; no purchase/activation)
- Render: free tier may be limited for persistent disk/always-on needs; paid instance + disk likely needed for reliable waitlist persistence (confirm current Render pricing before owner decision).
- Resend: free tier may cover low volume; paid plan depends on volume/sender requirements.
- Domain: owner-managed.
- No payment details added. No services activated.
