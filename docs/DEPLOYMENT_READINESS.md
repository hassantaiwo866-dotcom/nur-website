# Nūr Website — Deployment Readiness

**Status:** Technical preparation (no deploy performed)  
**Date:** 2026-12-20

## Build / runtime

- Framework: Astro (static output)
- Node: `>=22.23.4` (`package.json` engines)
- Install: `npm ci`
- Build: `npm run build`
- Preview: `npm run preview`
- Output: `dist/`

## Required owner configuration before upload

1. **Approved production domain** ? set `SITE_URL=https://<approved-domain>` for production builds (enables canonical/OG/Twitter absolute URLs).
2. **Legal/privacy owner details** ? approved legal entity/name, privacy contact email/address, and final privacy/legal copy. Do not invent.
3. **Closed-alpha/waitlist decision** ? keep closed status (current) or approve a real backend + privacy notice + consent + retention + double opt-in + unsubscribe before collecting any email.
4. **Hosting provider choice** ? static host (Cloudflare Pages/Netlify/etc.). Configure 404 handling to serve `404.html`.

## What is already prepared

- Static Astro build passes (`npm run build`, 3 pages including 404).
- `SITE_URL`-driven canonical/social metadata (no hardcoded domain).
- `robots.txt` present (allows crawling; sitemap not generated because final domain is not approved).
- 404 page present.
- No analytics/tracking scripts, no form submission, no auth, no waitlist backend, no secrets committed.

## What still requires real verification

- Browser QA on real devices/viewports (mobile/tablet/desktop), keyboard navigation, screen reader, reduced-motion behavior.
- Performance measurement (Lighthouse/WebPageTest) on representative mobile network/device conditions.
- Hosting-platform 404/status/header behavior.
- Final legal/privacy review against actual hosting provider data processing.

## Upload steps (owner action)

1. Confirm owner items above.
2. On Windows: `npm.cmd ci`
3. `set SITE_URL=https://<approved-domain>` (PowerShell: `$env:SITE_URL='https://<approved-domain>'`)
4. `npm.cmd run build`
5. Upload contents of `dist/` to static host.
6. Configure custom 404 to `/404.html` (or host equivalent).
7. Smoke test: `/`, `/how-it-works/`, unknown URL returns 404 page, mobile nav, hero fallback/reduced motion, metadata.
