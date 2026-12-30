# Nūr Website — Implementation Progress

**Updated:** 30 December 2026  
**Current change branch:** `fix/production-domain-ai-discovery`

**Branch:** `feature/website-design-system`

## Current milestone: homepage foundation and first secondary page

Initial homepage sections, shared layout source and the standalone How Nūr Works page are committed to this branch. This is source-control progress, not a verified release. The Astro build, browser behaviour, accessibility and physical-device rendering have not yet been tested.

### Implemented in source control

- Global CSS tokens for the approved forest-green identity and system-preference themes.
- Shared Astro document layout, metadata defaults, skip link, header and responsive footer.
- Responsive navigation and homepage hero with CSS-generated concentric light, emerald illumination and horizon arc.
- Standalone `/how-it-works/` page with seven-stage cycle visual, detailed explanations, reflective prompts and explicit product boundaries.
- Privacy-first interactive Hold demonstration with ready, running, complete and early-ended states.
- Seven-stage product philosophy section: PROTECT, RESIST, RECOVER, REBUILD, LIVE, LEARN and ADAPT.
- Six-card feature grid: Nūr Shield, Focus, Reset & Recovery, Insights & Growth, Accountability and optional Islamic Mode.
- Privacy & Trust section: three principles, local-versus-online explanation, accountability boundary and export/deletion limitations.
- What Nūr Cannot Do preview: six concise boundary cards covering protection, user agency, recovery, Islamic Mode, privacy/accountability and AI/real-world support.
- About Nūr preview: purpose, six-stage guiding framework, non-shaming product principles and an honest development-status note.
- Homepage FAQ: six questions covering product purpose, protection limits, data storage, accountability, Islamic Mode and current availability. Uses native HTML disclosures.
- Final homepage callout states that Nūr is in development and closed-alpha applications are not open. Its link leads to the existing How Nūr Works section; it does not collect data.
- Responsive footer groups links into Explore, Trust and Availability, linking only to existing homepage anchors.
- Product claims qualified against inspected app source and privacy inventory.
- Responsive layouts, reduced-motion handling and visible focus styling.

### Website source files

- `src/styles/global.css`
- `src/layouts/BaseLayout.astro`
- `src/components/layout/SiteHeader.astro`
- `src/components/home/HeroSection.astro`
- `src/components/home/HoldDemo.astro`
- `src/components/home/ProductLoop.astro`
- `src/components/home/FeatureGrid.astro`
- `src/components/home/PrivacyTrust.astro`
- `src/components/home/LimitsPreview.astro`
- `src/components/home/AboutPreview.astro`
- `src/components/home/FAQPreview.astro`
- `src/components/home/AlphaCallout.astro`
- `src/pages/index.astro`
- `src/pages/how-it-works.astro`

### Documentation updated

- `docs/COMPONENT_ARCHITECTURE.md`
- `docs/INFORMATION_ARCHITECTURE.md`
- `docs/CLOSED_ALPHA_ACCESS_SPEC.md`
- `docs/HOW_NUR_WORKS_SPEC.md`
- `docs/FEATURES_SECTION_SPEC.md`
- `docs/PRIVACY_TRUST_SECTION_SPEC.md`
- `docs/WHAT_NUR_CANNOT_DO_SPEC.md`
- `docs/ABOUT_NUR_SECTION_SPEC.md`
- `docs/FAQ_SECTION_SPEC.md`
- `docs/IMPLEMENTATION_PROGRESS.md`

### Deliberately not implemented

- Closed-alpha registration or waitlist submission.
- Analytics, cookies, trackers or third-party scripts.
- Fabricated app screenshots, testimonials or metrics.
- Live app-user integrations or app data access.
- Legal pages, support contact or data-request service.
- Public deployment, domain configuration or hosting.
- Claims that protection is unbreakable, accountability is fully verified, export/deletion is complete or insights are comprehensive.

## Verification status

| Check | Status |
|---|---|
| Homepage sections committed | Complete |
| Standalone How Nūr Works page committed | Complete |
| Shared navigation and footer secondary-route links updated | Complete |
| Closed-alpha status callout committed | Complete |
| Responsive footer source committed | Complete |
| Footer and CTA destinations checked against current homepage IDs | Complete (source review) |
| Documentation updated | Complete |
| GitHub source readback | Complete |
| App privacy source/docs reviewed | Complete (static source review) |
| App tests run in this task | No |
| Astro production build | Not run |
| Type checking | Not run |
| Accessibility/contrast audit | Not run |
| Real-device visual review | Not run |
| Deployment | Not configured |

## Integration note

The user's existing local Astro scaffold remains on their PC and has not been reconciled with this branch. Before merging or deploying, inspect local Git status, package files, Astro configuration, source files and tests. Preserve local work; do not reset or overwrite it.

A successful production build and browser review are required before describing the website as working.

## 12 December 2026 — Local verification and mobile refinements

### Local changes
- Improved homepage feature-card description readability.
- Increased mobile FAQ answer and note text sizes while preserving native HTML disclosures.
- Improved mobile footer link and supporting-text readability.
- Preserved existing hero and navigation work in the local working tree.

### Verification completed
| Check | Result |
|---|---|
| `git diff --check` | Passed |
| Astro production build | Passed; 2 static routes generated |
| Homepage and How Nūr Works build output | Generated successfully |
| Pixel 7 footer visual review | User reports footer looks clean |

### Still outstanding
- Full mobile walkthrough confirmation across navigation, hero, feature cards and FAQ.
- Keyboard and screen-reader testing.
- WCAG 2.2 AA contrast and accessibility audit.
- Automated browser/device testing.
- Deployment and production-host verification.

**Verification boundary:** A successful local build confirms that Astro can generate the two pages. It does not establish that every interaction, accessibility requirement or production deployment has been verified.

## Visual refinement — motion polish

- Added progressive section reveals to the homepage using native IntersectionObserver.
- Kept the hero's existing ambient animation unchanged.
- Added restrained hover feedback for feature and process cards on pointer devices.
- Added subtle press feedback to primary and demo controls.
- Kept content visible when JavaScript or IntersectionObserver is unavailable.
- Respected the reduced-motion preference.
- No dependencies or third-party scripts added.

Verification: pending local production build and browser/device review.

## 15 December 2026 — Homepage visual refinement

### Hero
- Adjusted desktop column proportions to give the headline more room.
- Reduced headline sizing at intermediate desktop widths.
- Brought the orbital visual closer to the content.
- Added shorter-screen spacing adjustments.
- Preserved mobile stacking, existing copy and reduced-motion behaviour.

### Feature section
- Refined the six existing feature cards with restrained emerald accents.
- Improved spacing, typography, borders and card hierarchy.
- Preserved feature descriptions and implementation-status qualifications.
- Kept the existing responsive three-column, two-column and one-column layouts.

### Seven-stage process
- Refined the process cards with numbered circular markers and consistent visual treatment.
- Arranged the seven stages in a centred four-card / three-card desktop composition.
- Preserved all seven stages, descriptions and the framework availability disclaimer.
- Retained two-column tablet and single-column mobile layouts.

### Constraints preserved
- No new dependencies or third-party scripts.
- No new product capabilities or availability claims.
- Existing Hold demo and navigation interactions remain untouched.
- Existing forest-green and emerald palette retained.

### Verification
- Hero production build: passed before this batch.
- Feature/process production build: pending.
- Final whitespace check: pending.
- Visual review across desktop and mobile: pending.

## 15 December 2026 — Seven-stage journey visual refinement

- Replaced the previous compact orbit with a seven-point visual journey.
- Added numbered markers representing all seven Nūr stages.
- Refined stage cards with emerald accents, improved spacing and subtle hover treatment.
- Preserved all seven stage descriptions and existing product-boundary disclaimer.
- Preserved responsive tablet and mobile layouts.
- User visually confirmed that the orbit displays correctly and the section looks clean.
- Verification: `npm.cmd run build` passed; `git diff --check` passed.
- No new dependencies, commits or pushes.

## 15 December 2026 — Feature grid visual refinement

- Refined all six feature cards with distinct decorative illustrations.
- Added visual motifs for Protection, Focus, Reset & Recovery, Insights & Growth, Accountability, and Islamic Mode.
- Preserved existing feature descriptions, availability notes, and product-status wording.
- Improved card spacing, visual hierarchy, and responsive layouts.
- Kept the existing forest-green and emerald palette.
- Used lightweight CSS illustrations; no new image assets or dependencies.
- User visually confirmed the section displays correctly on desktop and mobile.
- Verification: `npm.cmd run build` passed; `git diff --check` passed.
- No commits or pushes.

## 15 December 2026 — About section image refinement
- Consolidated duplicate and conflicting About section CSS rules.
- Changed the portrait image to `object-fit: contain` to prevent unwanted cropping.
- Retained the existing portrait caption, gradient overlay and closing-panel image.
- Preserved responsive desktop and mobile layouts.
- User visually confirmed that the updated layout works.
- No new dependencies, commits or pushes.

## 15 December 2026 — Hold Demo refinement

- Added a smooth transition to the 10-second countdown progress ring.
- Improved keyboard focus visibility for interactive controls.
- Moved the website-preview disclaimer into the normal card layout to prevent overlap.
- Preserved reduced-motion support.
- Preserved the existing ready, running, complete and ended states.
- Preserved timer cleanup, live announcements and user-controlled pause actions.
- User confirmed that the updated demo works in the browser.
- Astro production build passed: 2 pages generated.
- `git diff --check` passed with no whitespace errors.
- No new dependencies, commits or pushes.

## 15 December 2026 — Privacy & Trust visual refinement

- Added alternating forest-green surfaces to improve visual hierarchy.
- Refined the three privacy principles into individual cards.
- Added visual separation between device storage and online services.
- Refined the user-controlled sharing illustration.
- Improved the deletion guidance panel.
- Preserved all privacy limitations, implementation caveats and transparency statements.
- Preserved responsive layouts and reduced-motion support.
- User confirmed that the updated section works.
- Astro production build passed: 2 pages generated.
- `git diff --check` reported no whitespace errors.
- No new dependencies, commits or pushes.

## 15 December 2026 — FAQ, Alpha Callout and footer refinement

- Refined the FAQ Preview cards, open states, spacing, focus visibility and mobile layout.
- Preserved all six FAQ questions and answers and native `<details>` behaviour.
- Refined the Alpha Callout visual hierarchy and availability panel.
- Preserved explicit messaging that closed-alpha applications are not open and this website collects no registrations.
- Refined the footer layout, navigation groups, availability label and responsive presentation.
- Preserved existing footer destinations, dynamic copyright year and section-reveal behaviour.
- Preserved reduced-motion support and keyboard focus visibility.
- Astro production build passed: 2 pages generated.
- `git diff --check` reported no whitespace errors; only expected line-ending warnings.
- No new dependencies, commits or pushes.

## 17 December 2026 — Homepage feature layers and verification

- Organised the six existing homepage features into three groups: Protection, Regulation and Development.
- Kept Accountability and Islamic Mode in a separate Additional support group.
- Preserved the existing illustrated feature-card design and feature descriptions.
- Corrected feature heading selectors to match the updated markup, including mobile styles.
- Preserved existing feature availability caveats; grouping does not imply that every capability is fully implemented.
- Astro production build passed: 2 static pages generated (`/` and `/how-it-works/`).
- `git diff --check` passed with no whitespace errors; only expected LF/CRLF warnings.
- No new dependencies, commits or pushes.

## 18 December 2026 - Hold Demo visual refinement

- Refined the Hold Demo card with restrained ambient lighting and rounded decorative layers.
- Refined the circular timer/orbit presentation.
- Removed card-level overflow clipping so keyboard focus outlines remain visible.
- Preserved the existing demo states, timer behaviour, copy, and interactions.
- Astro production build passed: 2 static pages generated (/ and /how-it-works/).
- git diff --check reported no whitespace errors; only expected LF/CRLF warnings.
- Build retains a Vite warning about a JavaScript chunk exceeding 500 kB.
- Browser-level visual and keyboard-focus verification remains pending.
- No new dependencies, commits or pushes.

## 18 December 2026 - Approved section-specific visual direction

- Documented the approved visual direction for the landing-page hero,
  How Nūr Works, feature sections, and About/recovery sections.
- Clarified that the orbital globe belongs to the hero and must not become
  a site-wide background or a repeated visual across other sections.
- Recorded the existing local HeroSection.astro globe structure without
  claiming that its animation or runtime behaviour has been fully verified.
- Recorded the other section treatments as approved design direction,
  not completed implementation.
- No source components or layout files changed.
- No new dependencies, commits or pushes.

## 18 December 2026 - Cinematic hero globe

- Implemented a time-driven shader light direction and restrained moving illumination.
- Removed continuous rotation of the globe sphere; its initial orientation remains unchanged.
- Preserved both independently animated orbital paths and their existing geometry.
- Preserved viewport visibility and page-visibility animation controls.
- Preserved the static fallback and reduced-motion behaviour.
- Runtime appearance, mobile rendering, performance and production build remain to be verified.
- No new dependencies, commits or pushes.
## Hero globe: frame-independent animation correction

- Replaced fixed per-frame increments with elapsed-time-based animation.
- Shader lighting advances according to elapsed seconds rather than frame count.
- The two existing orbital paths move in opposite directions at 0.12 and 0.09 radians per second.
- Frame delta is capped at 0.05 seconds to prevent large jumps after pauses.
- The globe itself remains stationary; its initial visual orientation is preserved.
- Existing viewport visibility, page visibility, reduced-motion handling and static fallback are retained.
- Production build and browser appearance still require verification.

## 20 December 2026 — Hero globe lighting and orbit visibility

- Increased the travel range and speed of the soft directional light across the existing globe surface.
- Strengthened directional illumination so the existing terrain and grid are easier to read.
- Increased the moving green edge glow to give the stationary sphere more visible depth.
- Increased the two existing orbit lines' opacity moderately; their opposing time-based movement is retained.
- Kept the globe itself stationary. No continuous sphere rotation was introduced.
- Preserved the existing viewport, page-visibility and reduced-motion controls.
- No new dependencies, geometry effects, global backgrounds or third-party scripts.
- Production build and browser appearance verification: pending.

## 20 December 2026 - Development handover: brand, globe diagnosis and verification

### Initial repository findings

- Local branch `feature/local-astro-integration` at `dba3030`, at the same commit as
  `origin/feature/website-design-system` (0 ahead, 0 behind).
- The remote also carries `main`, `origin/main` and `origin/docs/video-research-website-20261210`;
  none is ahead of the checked-out branch.
- The working tree contained substantial pre-existing local modifications and untracked files
  (Astro scaffold, globe script, images, docs). All were preserved; nothing was reset,
  stashed, cleaned or overwritten. No commit, push, merge or branch change was made.
- Package scripts: `dev`, `build`, `preview`, `astro`. No test runner, linter or type-check script
  is configured.

### Brand spelling

- The header and footer wordmarks rendered lowercase `nūr.`. The visible brand is now `Nūr.` in
  `SiteHeader.astro` and `BaseLayout.astro`, preserving the macron and the existing accent dot.
- The browser title and metadata already used `Nūr`; no typography or visual-identity changes
  were made. No plain `Nur` visible references remain in the current source.

### Historical status at time of entry — sign-up / sign-in and waitlist decision (superseded 30 December 2026)

- Documentation consistently places accounts in the Android application and forbids inventing
  website authentication. Dedicated sign-up/sign-in pages are **not required** for this release;
  no auth system or non-functional login buttons were added.
- `docs/CLOSED_ALPHA_ACCESS_SPEC.md` states that applications are closed and forbids a decorative
  waitlist form until a separate, secured backend (validation, rate limiting, double opt-in,
  retention, unsubscribe) exists. No such backend or credentials are present.
- The existing AlphaCallout therefore remains an honest status display. No waitlist was
  implemented and no personal data is collected. The gap and recommended architecture are
  recorded in `docs/CLOSED_ALPHA_ACCESS_SPEC.md` and `docs/WEBSITE_PRODUCT_STATUS.md`.

### Hero globe: investigation before adjustment

- Browser instrumentation confirmed the WebGL canvas mounts correctly (fallback fades to 0) and
  `uTime` reaches the shader. `readPixels` is unusable because Three.js clears the drawing buffer,
  so the canvas was copied into a 2D canvas inside `requestAnimationFrame`.
- Before adjustment, the central sphere region changed ~97% of pixels over 4 s, but quadrant
  luminance shifted only slightly (top -6.24, left +5.18, right -0.97 over 5 s). The light was
  technically animating, but as a gentle whole-face gradient rather than a visible travelling
  illumination front. This explained the report that the glow looked static.
- The lighting block in `src/scripts/hero-globe.ts` was adjusted to produce a distinct moving
  sweep: horizontal range increased, a narrower/brighter highlight band, and a stronger moving
  atmospheric edge contribution. The globe sphere is still stationary; terrain and grid still come
  from the unchanged static `vPosition`; both opposing orbits and all viewport, page-visibility
  and reduced-motion controls are untouched.
- After adjustment, the same 5 s quadrant measurement showed a clear directional sweep
  (top +40.93, left +25.17, right -8.56). This is a runtime browser measurement, not a claim based
  on the build alone.

### Verification

- Production build passed: 2 static pages generated (`/` and `/how-it-works/`).
- `git diff --check`: see final verification record below.
- Browser checks: canvas mounted, single canvas, fallback faded, no console errors.
- Large-bundle warning: the >500 kB chunk is `three.module` (528,910 bytes). It is dynamically
  imported when the globe enters the viewport and is not module-preloaded in the built HTML, so it
  is not in the critical first-load path. Reducing it further would require replacing Three.js with
  hand-written WebGL, which is not justified by the current architecture.

No new dependencies, commits, pushes, merges or branch changes.
---

### Phase 12 clarification — 30 December 2026

The earlier waitlist statements in this implementation history describe the state at the time they were written. They are historical, not the current implementation status.

The website now contains:
- An email-only early-access waitlist page with explicit consent.
- A separate Node/SQLite waitlist API reference implementation.
- Local backend tests and a documented deployment-readiness boundary.

Current operational status:
- Implemented locally and tested locally.
- Waitlist API not deployed.
- Production endpoint not configured.
- Public email collection inactive.
- Real email delivery and production operation unverified.

The waitlist is for product and early-access updates, not closed-alpha applications or guaranteed invitations. The decision not to add website sign-up/sign-in remains in force.

See `docs/WAITLIST_ARCHITECTURE.md`, `docs/DEPLOYMENT_READINESS.md` and `docs/CLOSED_ALPHA_ACCESS_SPEC.md` for the current position.


---

## 30 December 2026 — Production domain and AI-discovery metadata correction

### Changed
- Updated `public/llms.txt` to identify `https://nurappproductivity.com/` as the production website instead of saying the domain is not configured.
- Updated `public/llms-full.txt` with the production website and canonical public route URLs, while preserving the existing implementation-status and waitlist limitations.
- Updated `public/robots.txt` with `Sitemap: https://nurappproductivity.com/sitemap.xml`.
- Clarified the `SITE_URL` build-time comment in `astro.config.mjs`.
- Updated `docs/AI_DISCOVERY_ARCHITECTURE.md` and `docs/DEPLOYMENT_READINESS.md` with user-supplied production evidence and remaining verification requirements.

### Production evidence available before this change
- User confirmed `/for-ai/` loads on the custom domain in a private window.
- User supplied a sitemap containing the four production-domain routes.
- User supplied the stale `/llms.txt` content that prompted this correction.

### Verification boundary
- All changed files were read back from the dedicated GitHub branch after the writes.
- No local Astro build, test suite, browser test, or post-deployment HTTP check was run as part of this change.
- The corrected AI text files and robots sitemap directive still require a successful Cloudflare Pages deployment and production readback.
- The waitlist API remains undeployed and public email collection must remain inactive.
- No DNS, Cloudflare settings, production branch, or existing open PR was changed.


## 30 December 2026 — Hero globe visibility and motion refinement (review branch)

### Changes prepared
- Increased the mobile hero globe opacity from 0.58 to 0.76 and the narrow-mobile value from 0.48 to 0.70 so its green grid and land detail remain more legible behind the hero content.
- Added extremely slow surface rotation (0.018 radians per second; approximately one revolution every 5.8 minutes) while retaining the existing moving light and orbital rings.
- Kept the existing visibility/page-visibility pause behavior, low-power renderer preference, pixel-ratio cap, static image fallback and reduced-motion behavior.
- No new dependency, analytics or external request added.

### Verification boundary
- Source changes are on `refine/hero-globe-visibility-motion` and are not merged or deployed.
- Local Astro build, real-device comparison and browser performance checks remain pending.
- The supplied phone and desktop-emulation photographs show a visual difference, but do not establish a single root cause. Compare the same URL, browser zoom, viewport, device-pixel ratio, color mode and WebGL availability during QA.


### Verification update — 30 December 2026

The earlier pending items above have since been checked:

- User ran `npm.cmd install` successfully and `npm.cmd run build` completed successfully (5 static pages; 2.35 seconds reported).
- User checked the globe on a physical phone over the local development server and confirmed visibility, text readability and subtle rotation.
- User compared the desktop browser at the same viewport and confirmed the globe is equally clear.
- GitHub Cloudflare Pages check for commit `3ef05900c304c201b43095cc58722eb8d0b8467a` completed successfully and published a branch preview at `https://refine-hero-globe-visibility.nur-website.pages.dev`.
- This is a branch preview deployment only. The production branch and custom domain were not changed by this PR.
- Browser performance profiling and Lighthouse/WebPageTest measurements remain outstanding.
- Dependency audit on the local install reports five vulnerabilities (Astro moderate, SVGO moderate, css-select high, css-what moderate, domutils high). This is a pre-existing dependency-tree issue and is being investigated separately; no forced downgrade or dependency override has been applied.

The PR description and this update supersede the earlier pending build/device statements above. No production deployment or waitlist activation is authorised by this change.
