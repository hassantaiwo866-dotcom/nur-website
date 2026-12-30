# Nūr Website — Deployment Readiness

**Status:** STATIC WEBSITE DEPLOYED / CUSTOM DOMAIN ROUTES VERIFIED IN PART / WAITLIST API NOT DEPLOYED / REGISTRATION FAIL-CLOSED GUARD ADDED ON REVIEW BRANCH
**Date:** 2026-12-30

## Build / runtime

- Website framework: Astro (static output)
- Node: `>=22.23.4` (`package.json` engines)
- Install: `npm ci`
- Build: `npm run build`
- Preview: `npm run preview`
- Output: `dist/`

## Static website deployment and waitlist activation are separate decisions

The Astro website is deployed independently of the waitlist API. The production domain is `https://nurappproductivity.com/`. A static website deployment does not authorise or activate waitlist collection.

Keep `PUBLIC_WAITLIST_ENDPOINT` unset in the static website build until the separate API has been deployed, production security and privacy requirements have been approved, real email delivery and end-to-end flows have been verified, and the owner explicitly approves activation.

The `/waitlist/` page may therefore be publicly visible while clearly reporting that submissions are unavailable.

## Static production evidence (30 December 2026)

- User confirmed that `https://nurappproductivity.com/for-ai/` loads successfully in a private/incognito window.
- User supplied the production `/sitemap.xml` response. It contains four absolute URLs on `https://nurappproductivity.com/`: home, `/how-it-works/`, `/for-ai/`, and `/waitlist/`.
- The sitemap output demonstrates that the production build has an effective `SITE_URL` value for this domain.
- The user supplied the current `/llms.txt` body, which still incorrectly states that the production domain is not configured. The public AI text resources are being corrected on a dedicated branch.
- The corrected `/llms.txt` and `/llms-full.txt` have not yet been verified on the production domain. Do not mark this task complete until their deployed content is checked.
- This evidence does not establish Universal SSL configuration, complete browser/device QA, accessibility, performance, or every route's current HTTP status.

## Waitlist deployment preparation (Render + Resend target, not deployed)

### Implemented locally / tested locally
- Waitlist API: `services/waitlist-api` (Node + built-in SQLite, no new deps).
- Local tests pass: `node --test services/waitlist-api/test/*.test.js` (42/42, 0 failures), `npm.cmd run build`, `git diff --check`.
- GET validates token and shows explanatory explicit-action confirmation (no state change); POST revalidates token and performs a single atomic transaction with single-use token consumption.
- Server-authoritative consent timestamp/policy version; single active verification token; fresh explicit consent for re-subscription; invalidated/old tokens unusable.
- Request validation returns 400/413; numeric env vars validated at startup (`PORT`, `TOKEN_TTL_HOURS`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `RATE_LIMIT_MAX_ENTRIES`, `EMAIL_TIMEOUT_MS`) along with absolute HTTP/HTTPS `APP_BASE_URL` and `WAITLIST_API_BASE_URL` (malformed URLs, unsupported schemes, missing hosts, and embedded credentials rejected at startup); no internal exception/DB leakage; generic subscribe responses.
- Admin export server-to-server only with constant-time key comparison, minimal fields (`email`, `consent_timestamp`, `policy_version`, `verified_at`), no CORS headers; no credential/email logging.
- Security headers on all responses: `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`; confirmation pages also set restrictive CSP and load no third-party resources.
- Health check: `/health` (DB reachability check); DB path configurable via `DB_PATH`; safe startup migrations.
- Resend HTTPS adapter implemented with env config + timeout/failure handling; **mocked tests only — not real delivery verification; no real emails sent.**

### Registration safety guard (review branch; not merged or deployed)
- `WAITLIST_REGISTRATION_ENABLED` is fail-closed: absent, empty, `false`, or any value other than the exact string `true` disables subscription.
- Disabled `POST /api/waitlist/subscribe` returns `503 registration_disabled` before rate limiting, request-body parsing, SQLite writes, token creation or email delivery.
- `GET /api/waitlist/status` reports `registrationEnabled`; `operational` continues to mean service/database health, not that collection is open.
- Render Blueprint sets `WAITLIST_REGISTRATION_ENABLED=false` explicitly. Enabling it requires deliberate owner approval after privacy/security gates.
- A regression test checks disabled status, 503 response, zero contact rows and zero outbound messages. Existing flow tests opt in only in their isolated test harness.

### Render (requires owner-approved deployment)
- Use a single Node Web Service with persistent disk (SQLite is not safe on ephemeral filesystem).
- Start command: `npm start`
- Health check path: `/health`
- Set `DB_PATH` to persistent disk path (e.g. `/var/data/waitlist.sqlite`). Keep `WAITLIST_REGISTRATION_ENABLED=false` in Render until a private test is explicitly approved.
- Set `HOST=0.0.0.0`, `APP_BASE_URL`, `WAITLIST_API_BASE_URL`, `CORS_ALLOWED_ORIGINS`, `ADMIN_API_KEY`.
- `render.yaml` sets `TRUST_PROXY=false` by default, so `X-Forwarded-For` is ignored and spoofed headers cannot bypass rate limiting. Enable `TRUST_PROXY=true` **only** after verifying on the real hosting platform that its proxy overwrites `X-Forwarded-For` and blocks direct origin access; **Render proxy behavior is NOT verified**. With `true`, only a valid first-hop IP is used; malformed values fall back to the socket peer. Local tests cover trusted, untrusted and malformed-header modes.
- Rate limiter is bounded and process-local in-memory (expired-entry pruning, capacity cap, active-window preservation): **not distributed, not shared between instances, resets when the process restarts**; the `render.yaml` reference assumes one instance (`numInstances: 1`). Additional production abuse protection (verified trusted proxy/WAF/shared limiter/monitoring) is still required; in-memory limiting is **not sufficient production protection**.
- Backup/restore owner responsibility: copy/restore SQLite DB file (+ WAL/SHM when present) from persistent disk.
- Provisional manual retention cleanup (`npm run cleanup`, `src/cleanup.js`) removes stale unverified pending contacts after a **provisional 30 days** (awaiting owner/privacy approval) plus expired/consumed tokens; no automatic scheduler; verified and unsubscribed records are preserved.

### Resend (requires owner-approved config; no emails sent)
- Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, `EMAIL_FROM` (approved sender/domain).
- Do not send real emails until owner approves a private test mailbox test.
- Real-provider verification required before any public registration.

## Required owner configuration before waitlist activation

1. **Legal/privacy owner details** — approved legal entity/name, privacy contact, retention/deletion/consent copy.
2. **Render deployment** — approved account/service, persistent disk, env vars, HTTPS, single instance, registration kill switch confirmed false, real `TRUST_PROXY` / `X-Forwarded-For` behavior verified (keep `false` unless verified).
3. **Resend configuration** — approved sender/domain/DNS and secrets; private test mailbox E2E only after approval.
4. **Waitlist activation** — set `PUBLIC_WAITLIST_ENDPOINT=https://<approved-api>/api/waitlist/subscribe` only after deployment + real-provider verification + owner approval.

## What is already prepared

- Static Astro build passes (5 pages including 404).
- Production site is served at `https://nurappproductivity.com/`; observed sitemap uses absolute URLs for the four public routes.
- `SITE_URL`-driven canonical/social metadata and sitemap (no hardcoded domain).
- `robots.txt`, `llms.txt`, `llms-full.txt`, `/for-ai/` present.
- `/waitlist/` page implemented (email + explicit consent + validation); submits only to configured HTTPS `PUBLIC_WAITLIST_ENDPOINT`.
- Waitlist API implemented locally with hashed single-use tokens, GET-confirmation/POST-action verify/unsubscribe/delete flows, server-authoritative consent metadata, admin export auth, process-local rate limiting, health check, file/console/resend(mocked) email adapters.
- Correct `Nūr` branding across website, API, email templates, and docs.
- No analytics/tracking scripts, no secrets committed.

## What still requires real verification

- Corrected production `/llms.txt` and `/llms-full.txt` response after deployment.
- Render persistent-disk deployment behavior (real service).
- Real Resend delivery (test mailbox only, owner-approved); mocked tests are not delivery verification.
- Real end-to-end: submit -> GET confirmation -> POST verify -> GET confirmation -> POST unsubscribe/delete on deployed env.
- Browser QA on real devices/viewports, keyboard navigation, screen reader, reduced-motion behavior.
- Performance measurement (Lighthouse/WebPageTest).
- Hosting-platform 404/status/header behavior and `TRUST_PROXY` header handling.
- Final legal/privacy review against actual hosting/provider data processing.
- Production abuse protection beyond the bounded process-local limiter (shared rate limiting / WAF / monitoring).
- Owner/privacy approval of provisional 30-day pending-contact retention and any unsubscribed-record retention before automated cleanup is considered.

## Upload steps (owner action, when approved)

1. Confirm owner items above.
2. On Windows: `npm.cmd ci`
3. Set `SITE_URL=https://nurappproductivity.com` for production builds (PowerShell: `$env:SITE_URL='https://nurappproductivity.com'`).
4. Keep `PUBLIC_WAITLIST_ENDPOINT` unset until waitlist backend is deployed and real-provider E2E passes.
5. `npm.cmd run build`
6. Upload contents of `dist/` to static host.
7. Configure custom 404 to `/404.html`.
8. Smoke test: `/`, `/how-it-works/`, `/for-ai/`, `/waitlist/`, unknown URL returns 404 page.
9. Private waitlist E2E (test mailbox only, after owner approval): submit -> GET confirmation -> POST verify -> GET confirmation -> POST unsubscribe/delete; confirm no email enumeration, no state change on GET, and consent/timestamps recorded.
