# Nūr Website — AI Discovery Architecture

**Status:** Implemented (static public resources)
**Date:** 2026-12-30
**Scope:** Public website only. No private app data, no secrets, no internal docs exposed beyond what is intentionally public.

## Objective
Make Nūr understandable and accurately describable by search engines, AI assistants, and agents without fabricating capabilities or controlling third-party recommendations.

## Implemented resources

| Resource | Purpose | Notes |
|---|---|---|
| `/llms.txt` | Concise machine-readable product summary | Public facts only; includes status/limits. |
| `/llms-full.txt` | Expanded public product reference | Evidence-based status, limits, privacy, AI guidance. |
| `/for-ai/` | Human+agent readable discovery page | Structured status table; clear implemented vs partial vs not operational. |
| `/waitlist/` | Early-access updates page | Form exists; submissions unavailable until the separate backend is deployed, verified and approved. |
| `/sitemap.xml` | Crawlable route list | Generated from `src/pages/sitemap.xml.ts`; production output confirms absolute `https://nurappproductivity.com/` URLs. |
| `/robots.txt` | Crawl policy | Allows crawling and points to the production sitemap. |
| JSON-LD (`WebSite` + `SoftwareApplication`) | Structured metadata | Embedded in `BaseLayout.astro`; truthful in-development/closed-alpha status; no fake ratings/reviews. |

## Production domain

The approved public website is `https://nurappproductivity.com/`.

The production sitemap returned by the deployed site contains absolute URLs for:
- `https://nurappproductivity.com/`
- `https://nurappproductivity.com/how-it-works/`
- `https://nurappproductivity.com/for-ai/`
- `https://nurappproductivity.com/waitlist/`

The `SITE_URL` build setting is therefore active in the observed production build. Keep canonical URLs and public AI-discovery links on this domain; do not use transient `pages.dev` deployment URLs in public copy.

## Content policy (public AI-readable)
Allowed: product name/tagline, purpose, philosophy, verified/partially-implemented/planned status, limits, privacy principles, public availability status, official public source links.
Not allowed: secrets, env vars, internal ops, private repos/docs not intended for public release, user data, fabricated testimonials/counts/certifications/endorsements, medical/religious/legal guarantees, claims that third-party AI platforms recommend Nūr.

## Claim-control rule
Every public claim must map to `docs/WEBSITE_PRODUCT_STATUS.md` or verified implementation evidence. If not verified, label as planned/unverified/verification required.

## Validation evidence (30 December 2026)
- User-confirmed private-window request for `https://nurappproductivity.com/for-ai/` loads successfully.
- User-provided production sitemap response contains the four absolute production URLs listed above.
- User-provided `/llms.txt` response exposed stale text claiming the production domain was not configured; the two public AI text files are being corrected in the same change.
- Do not treat the sitemap response as verification that the corrected `llms.txt` and `llms-full.txt` have deployed; verify both after deployment.
- Earlier local preview/build validation is recorded separately; it is not a substitute for production route checks.

## Remaining owner/config
- Add and verify the production sitemap directive in `robots.txt`.
- Approve any public contact details before publishing.
- Recheck both AI text resources after the Cloudflare Pages deployment completes.
