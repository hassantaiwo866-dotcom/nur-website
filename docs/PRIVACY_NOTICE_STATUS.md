# Nūr Website — Privacy Notice Status

**Date:** 30 December 2026  
**Branch:** `phase13/privacy-policy`  
**Status:** Preliminary website notice drafted; legal/operator review and production data-flow confirmation still required.

## Scope and current facts

- The notice at `/privacy/` covers the public website only. It does not replace the Android app's privacy information.
- Nūr is currently operated as an independent project and is not represented as an already registered company.
- Privacy contact supplied by the owner: `nurofficial0121@gmail.com`.
- The public site is hosted through Cloudflare Pages.
- The site source does not intentionally include analytics, advertising pixels or behavioural tracking scripts.
- The waitlist page and API reference implementation exist, but the production endpoint is not configured and public email collection is inactive.
- Closed-alpha access remains separate and invite-only.

## Important limitations

1. The operator's full legal identity and service address have not yet been supplied for publication. The current notice describes the operator accurately at a high level; it is not a substitute for completing controller identification before collecting personal data.
2. Cloudflare's exact log fields, access controls and retention are governed by its current service terms and settings. These have not been independently audited for this project.
3. Render and Resend are planned waitlist providers, not currently authorised recipients of website waitlist submissions. Their final configuration, processing terms and international-transfer safeguards must be checked before activation.
4. The 30-day pending-contact cleanup in the API implementation is provisional and is not an approved retention policy. No waitlist retention schedule has been adopted.
5. The notice is not legal advice or a legal-compliance certification. Obtain an appropriate Nigeria Data Protection Act 2023 review before enabling collection.

## Release gates before waitlist activation

- Confirm the controller's legal name and contact/address details (update after CAC registration if applicable).
- Approve purposes and lawful basis, consent wording, privacy rights workflow and contact ownership.
- Approve separate retention periods for pending, verified and unsubscribed records; configure and test deletion accordingly.
- Confirm actual hosting, database and email processors, data locations, contracts and transfer safeguards.
- Verify production security controls, persistent storage, backups/restore, rate limiting/WAF/monitoring and real email delivery.
- Complete private end-to-end subscribe, verify, unsubscribe and delete tests.
- Update this notice and the waitlist UI before setting `PUBLIC_WAITLIST_ENDPOINT`.
- Keep `PUBLIC_WAITLIST_ENDPOINT` unset until every gate is met and the owner explicitly approves activation.

## Files introduced

- `src/pages/privacy.astro` — preliminary public website privacy notice.
- `src/components/layout/SiteHeader.astro` — Privacy navigation points to `/privacy/`.
- `src/layouts/BaseLayout.astro` — footer privacy link points to `/privacy/`.

## Verification

Build, route smoke test and link checks must be run locally after this branch is checked out. No production waitlist activation is part of this phase.
