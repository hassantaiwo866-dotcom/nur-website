# Nūr Website — Opportunities from Uploaded Video References

**Research date:** 10 December 2026  
**Source:** User-uploaded video 148445.mp4 (third video in upload order; 33.31 seconds), with sign-in UX observations from 148165.mp4  
**Status:** Research and proposed audit checklist only. No website code, legal copy or production configuration changed.  
**Website repository:** `hassantaiwo866-dotcom/nur-website`  
**Research branch:** `docs/video-research-website-20261210`

## 1. Executive summary

The strongest website source is Video 3. It asks for a practical trust, privacy, legal-readiness, accessibility and content-integrity review. Video 2 adds a narrower sign-in UX lesson that applies only if the website later offers an account or access-request flow.

The existing Nūr website specifications already cover much of this ground: privacy/trust explanations, accessible forms, honest claims, no fake reviews, no unnecessary analytics or trackers, responsive design, and clear limitations. The opportunity is therefore to **turn the video checklist into a release-readiness audit**, not to duplicate existing website sections or add every possible legal page without first confirming the site's actual data collection and jurisdictional requirements.

## 2. Video 3 — 148445.mp4: source-derived checklist

The speaker asks for the following:

### Privacy, terms and legal readiness
- Privacy policy page.
- Terms and conditions page.
- Cookie policy.
- Check whether cookie consent is needed.
- Refund policy.
- Form consent.
- Collect only necessary data.
- Check applicable local laws and other legal risks.
- Add business details.

### Data and third-party behaviour
- Check analytics tracking.
- Check third-party embeds.

### Accessibility
- Add alt text.
- Check colour contrast.
- Make forms keyboard-friendly.
- Use clear button labels.

### Content integrity
- Remove fake reviews.
- Remove unsupported claims.
- Check copyright on images.

The video is a checklist prompt, not legal advice. It does not prove that every page, cookie banner or refund policy is required for Nūr. Requirements depend on the actual business model, visitor/user data, payment flows, third-party services, target jurisdictions and applicable law.

## 3. Existing Nūr website documentation — duplication check

The reviewed `feature/website-design-system` branch already documents:

- A Privacy & Trust section explaining local versus online data, accountability boundaries, and export/deletion limits.
- A prohibition on absolute privacy claims unless the release architecture proves them.
- No analytics, cookies, trackers or third-party scripts by default.
- A requirement to review any future analytics or embeds for purpose, privacy and legal implications.
- Accessible forms with explicit labels, useful validation and error messages; placeholders must not be the only labels.
- WCAG 2.2 AA as the accessibility target, including contrast, keyboard access, visible focus and reduced-motion support.
- A requirement not to publish fake testimonials, unsupported metrics, unverified claims or fabricated product screenshots.
- A content and asset strategy that avoids unnecessary heavy media and favours performance on mid-range Android and slower networks.
- Legal privacy notice and terms routes in the information architecture, but explicitly not yet implemented as operational legal pages.
- A closed-alpha state that does not collect data while the request system is not operational.

**Conclusion:** Do not add a second privacy section, duplicate form system, analytics layer or consent mechanism. Use the source checklist to verify the current specifications and implementation as the website is reconciled and prepared for launch.

## 4. Recommended website work

### P1 — Data-flow and privacy inventory before publishing legal pages

Create a release-specific inventory of:

- Every form and field.
- Whether a form submits to a server or is purely local.
- Purpose and necessity of each field.
- Where submissions are stored and for how long.
- Who can access them.
- Email, hosting, analytics, error reporting, CRM or other service providers.
- Cookies and local storage, including essential and non-essential purposes.
- Third-party embeds, fonts, video, maps, social widgets and external scripts.
- How a visitor can ask questions, withdraw consent or request data rights where applicable.

The current website documentation states that no analytics, trackers, third-party scripts, alpha registration or data-request service are implemented in the reviewed branch. Re-check the actual release build and hosting configuration before relying on that statement.

### P1 — Legal page readiness

Prepare formal privacy and terms pages only after the data-flow inventory is complete and the relevant legal review has been obtained.

- **Privacy notice:** describe actual data, purposes, legal basis where applicable, providers/recipients, retention, transfers, rights and contact route.
- **Terms:** define the service, eligibility, acceptable use, limitations, intellectual property and support boundaries.
- **Cookie notice/policy:** document actual cookies or similar technologies. Do not add a consent banner by default without determining what the site actually uses and which rules apply.
- **Refund policy:** only if the site sells a paid product, subscription, service or other refundable purchase. State the actual commercial terms and applicable consumer rights; do not invent a refund policy for a site that does not yet take payment.
- **Form consent and notices:** show a concise, contextual explanation beside each real form. Do not use a blanket consent checkbox for processing that does not require consent; distinguish necessary processing from optional communications.

Nūr is associated with Nigeria, but this document is not a Nigerian legal opinion. Have the final data flows and copy reviewed against applicable Nigerian requirements and any other jurisdictions the site targets before collecting personal data or accepting payments.

### P1 — Accessibility verification

Run an actual audit rather than relying only on source-level intentions:

- Every meaningful image has appropriate alternative text; decorative images use empty alt text.
- Colour contrast is checked in both light and dark themes.
- All navigation and forms work with keyboard only.
- Focus order is logical and visible.
- Inputs have persistent labels, instructions and accessible validation errors.
- Button labels describe their action.
- Controls have adequate touch targets.
- Screen-reader names/states are correct.
- Reduced-motion preferences are respected.
- Pages remain usable at narrow widths and with text zoom.

### P1 — Claims, reviews and intellectual property

- Remove fabricated testimonials, ratings, logos, user counts and performance metrics.
- Label product capabilities accurately as available, limited, in testing, in development or planned.
- Re-check all claims about protection, privacy, export, deletion, accountability, AI and outcomes against current app evidence.
- Maintain an asset register for images, icons, fonts, illustrations and video, recording source, licence/permission and attribution requirements.
- Do not assume that an image found online is free to use.
- Verify business identity and contact details before publishing them; never invent them.

### P2 — Analytics and third-party embeds

The existing Nūr direction is no analytics or third-party embeds by default. Keep that as the baseline unless a clear product need is demonstrated.

If a future integration is proposed:
1. Identify the exact purpose and data collected.
2. Minimise the data and avoid sensitive app-user information.
3. Review provider terms, retention, international transfers and security.
4. Determine whether notice or consent is required for the actual technology and jurisdictions.
5. Provide an equivalent experience if the embed is blocked.
6. Update the privacy notice and cookie documentation before release.
7. Test that no optional tracking runs before required consent.

## 5. Video 2 — 148165.mp4: sign-in and conversion UX

The second video suggests removing unnecessary sign-in tabs, making Google/Apple prominent, simplifying email sign-in, reducing decorative text, using genuine artwork, improving reachability, keeping privacy/terms links visible and indicating the last-used method.

For the public website, this applies only if a sign-in, alpha-request or other form flow is introduced.

Nūr-specific adaptation:

- Do not add a login system merely because the video recommends one.
- The website's current closed-alpha callout is documented as non-collecting and should remain honest until a real application process exists.
- If an access-request form is later approved, ask only for information needed to manage the request.
- Keep privacy information adjacent to the form.
- Use clear labels and one obvious primary action.
- Do not make Google/Apple authentication mandatory or add social sign-in without an actual account use case and security review.
- Do not add a last-used-method cookie or tracking mechanism without a clear need and privacy review.

## 6. Prioritised website action register

| Priority | Action | Classification | Acceptance evidence |
|---|---|---|---|
| P1 | Reconcile the actual Astro source and build configuration with the documented website branch | Existing project gate | Source present, build passes, browser review |
| P1 | Inventory forms, data flows, cookies, storage, scripts and embeds in the release build | Release-readiness audit | Reviewed inventory with owners and purposes |
| P1 | Prepare privacy notice and terms from actual data flows | Legal readiness | Qualified review and working links |
| P1 | Accessibility audit of all current pages and forms | Verification of existing requirements | Keyboard, screen reader, contrast and mobile results |
| P1 | Review claims, testimonials, metrics and feature status labels | Content governance | Evidence-linked content review |
| P1 | Create an asset/licence register | Content governance | Source and usage permission for each asset |
| P2 | Decide whether a cookie notice/consent mechanism is needed | Conditional legal/technical assessment | Cookie/script scan and jurisdiction review |
| P2 | Decide whether refund terms are needed | Conditional commercial/legal assessment | Confirmed payment model and reviewed policy |
| P2 | Add business details and support contact | Operational readiness | Verified legal/business identity and monitored contact |
| Defer | Analytics, trackers and third-party embeds | Not recommended by default | Clear need, privacy review and consent analysis |
| Defer | Website sign-in or alpha-request form | Not currently operational | Approved use case, backend, security and data lifecycle |

## 7. What not to do

- Do not add a cookie banner without checking the actual cookies and applicable rules.
- Do not publish generic legal templates that misdescribe Nūr's data practices.
- Do not add a refund page when there is no payment/refund process.
- Do not add a form just to increase conversions.
- Do not introduce analytics or tracking simply to measure sign-up performance.
- Do not use fake reviews, invented business details or unsupported compliance badges.
- Do not claim WCAG compliance until tested.
- Do not claim legal compliance merely because policy pages exist.

## 8. Source limitations

- Video 3 is a short checklist and does not provide legal analysis, jurisdiction-specific requirements or implementation details.
- Video 2 is a general sign-in UX opinion and does not establish Nūr's current authentication needs or user preferences.
- Video 1 (148447.mp4) is a short music/rap-style passage and does not contain a clear website recommendation.
- Existing Nūr website documents are specifications and source-control records. They do not prove that the current public website is deployed, build-verified, legally reviewed or accessibility-certified.
- This research did not change website source code, forms, analytics, cookies, legal pages, hosting or deployment.
