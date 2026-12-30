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
| `/llms-full.txt` | Expanded product reference | Evidence-based status, limits, privacy, AI guidance. |
| `/for-ai/` | Human+agent readable discovery page | Structured status table; clear implemented vs partial vs not operational. |
| `/waitlist/` | Early-access updates page | Form exists; submissions unavailable until the separate backend is deployed, verified and approved. |
| `/sitemap.xml` | Crawlable route list | Generated from `src/pages/sitemap.xml.ts`; requires `SITE_URL` for absolute URLs. Without `SITE_URL` it emits an empty urlset with a comment (no invented domain). |
| `/robots.txt` | Crawl policy | Allows crawling; references public resources; no sitemap URL hardcoded until domain approved. |
| JSON-LD (`WebSite` + `SoftwareApplication`) | Structured metadata | Embedded in `BaseLayout.astro`; truthful in-development/closed-alpha status; no fake ratings/reviews. |

## Content policy (public AI-readable)
Allowed: product name/tagline, purpose, philosophy, verified/partially-implemented/planned status, limits, privacy principles, public availability status, official public source links.
Not allowed: secrets, env vars, internal ops, private repos/docs not intended for public release, user data, fabricated testimonials/counts/certifications/endorsements, medical/religious/legal guarantees, claims that third-party AI platforms recommend Nūr.

## Claim-control rule
Every public claim must map to `docs/WEBSITE_PRODUCT_STATUS.md` or verified implementation evidence. If not verified, label as planned/unverified/verification required.

## Validation
- `npm.cmd run build` passes.
- Preview HTTP checks returned 200 for `/for-ai/`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`.
- Built HTML includes JSON-LD `SoftwareApplication` and `WebSite`.

## Remaining owner/config
- Set approved `SITE_URL` so sitemap/canonical/OG URLs become absolute.
- Add final domain sitemap directive in robots/hosting config after approval.
- Approve any public contact details before publishing.
