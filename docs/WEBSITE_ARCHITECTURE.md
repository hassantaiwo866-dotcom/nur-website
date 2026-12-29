# Nūr Website — Technical Architecture

**Status:** Proposed architecture  
**Date:** 25 November 2026  
**Framework:** Astro 7.4.13 (currently installed locally)  
**Language:** TypeScript  
**Rendering strategy:** Static-first  
**Repository:** `hassantaiwo866-dotcom/nur-website`

---

## 1. Architecture goals

The Nūr website should be:

1. Fast on mobile devices and slower networks.
2. Privacy-first by default.
3. Accessible and responsive.
4. Easy to maintain as the product grows.
5. Secure without unnecessary infrastructure.
6. Independent of the Nūr Android application's private data.
7. Honest about the difference between implemented and planned features.

The architecture should favour simplicity over unnecessary technical complexity.

## 2. Technology decisions

| Area | Direction | Status |
|---|---|---|
| Framework | Astro | Installed locally |
| Language | TypeScript | Installed/configured |
| Rendering | Static-first | Architectural decision |
| Styling | CSS, with reusable design tokens | To implement |
| Content | Markdown/MDX where useful | Proposed |
| Hosting | Cloudflare Pages candidate | Not selected |
| Waitlist backend | Separate Node + SQLite API (`services/waitlist-api`) | Implemented locally / tested locally; not deployed |
| Waitlist database | SQLite (persistent disk required when hosted) | Implemented locally; hosting/storage unverified |
| Transactional email | Resend HTTPS adapter (mocked tests only) | Prepared locally; real delivery unverified |
| Analytics | None initially | Product decision |
| CI | Build and quality checks | To implement |

Do not add a framework or service merely because it is available.

## 3. Application boundaries

The website and Android application are separate systems.

### Website responsibilities

- Public product information.
- Feature explanations.
- Privacy and trust information.
- Help and FAQ content.
- Closed-alpha information.
- Public support and legal information.
- Waitlist interface (implemented locally, public registration inactive) and future data-request interfaces.

### Android application responsibilities

- User accounts and application sessions.
- Protection configuration.
- Focus and recovery activity.
- Personal growth records.
- Accountability relationships.
- Islamic Mode preferences.
- Private application data.

### Boundary rules

- The website must not read private Android application storage.
- Do not expose Supabase service-role keys or other privileged credentials in browser code.
- Do not connect the public website directly to unrestricted application tables.
- Do not reuse the app's database as a public website database by default.
- Any future integration must use a narrowly scoped, authenticated server-side interface.
- Website visitor data and app user data must remain separate unless a documented, consent-based integration is approved.

## 4. Proposed project structure

```text
nur-website/
│
├── docs/
│   ├── WEBSITE_VISION.md
│   ├── WEBSITE_PRODUCT_STATUS.md
│   └── WEBSITE_ARCHITECTURE.md
│
├── public/
│   ├── favicon.svg
│   ├── images/
│   └── fonts/
│
├── src/
│   ├── assets/
│   ├── components/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── sections/
│   │   ├── interactive/
│   │   └── ui/
│   │
│   ├── content/
│   │   ├── journal/
│   │   └── help/
│   │
│   ├── layouts/
│   │   └── BaseLayout.astro
│   │
│   ├── pages/
│   │   ├── index.astro
│   │   ├── how-it-works.astro
│   │   ├── privacy.astro
│   │   ├── limitations.astro
│   │   ├── faq.astro
│   │   └── alpha/
│   │
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── global.css
│   │   └── utilities.css
│   │
│   └── utils/
│
├── tests/
├── astro.config.mjs
├── package.json
├── package-lock.json
└── tsconfig.json
```

This is the intended structure, not a claim that all directories and pages already exist.

Keep components focused. Avoid one enormous homepage component containing every section and interaction.

## 5. Rendering strategy

Use Astro's static-first approach.

- Render ordinary content as HTML at build time.
- Use client-side JavaScript only for interactions that require it.
- Avoid hydrating entire pages unnecessarily.
- Keep navigation and core content usable without JavaScript wherever practical.
- Do not add a client-side application framework unless a specific feature justifies it.

The homepage should remain lightweight even as more pages are introduced.

## 6. Design system

Create shared CSS variables for:

- Background and surface colours.
- Primary and muted text.
- Accent colours.
- Borders and shadows.
- Typography.
- Spacing.
- Responsive breakpoints.
- Animation duration and easing.

The initial dark palette is:

```css
:root {
  color-scheme: dark;

  --color-background: #03140F;
  --color-surface: #0D3023;
  --color-accent: #65D9A0;
  --color-text: #F1F7F3;
  --color-muted: #9AAFA6;
}
```

Provide a light theme that respects the visitor's system preference.

Use semantic HTML and reusable components. Avoid arbitrary one-off styling when a shared token or component is appropriate.

## 7. Navigation and page architecture

The public navigation should remain simple.

Initial navigation:

- Home
- How it works
- Privacy
- FAQ
- Join alpha

Additional pages can be introduced as the product and content mature.

Each page should use a shared layout containing:

- Accessible header and navigation.
- Main content landmark.
- Footer.
- Consistent metadata.
- Appropriate page title and description.

Use descriptive URLs and avoid unnecessary nesting.

## 8. Interactive component architecture

Interactive components should be isolated and lightweight.

### Hold demonstration

- Runs locally in the browser.
- Does not require an account.
- Does not send interaction data to a server.
- Provides a clear start and completion state.
- Supports keyboard operation and reduced motion.

### Reset demonstration

- Provides a simple breathing or pause exercise.
- Does not claim to provide medical treatment.
- Does not store personal responses by default.

### Focus demonstration

- A lightweight visual representation.
- Clearly labelled as a website demonstration.
- Does not claim to start an Android application session.

### Personal-path quiz

- Processes answers locally in the browser.
- Does not transmit answers by default.
- Does not persist sensitive answers without explicit consent.
- Provides a clear way to restart.

Keep interactive components separate from ordinary page content so they can be tested independently.

## 9. Waitlist architecture

**Status: Implemented locally / tested locally / not deployed / not publicly operational.** Public registration is inactive, real email delivery is unverified, hosting/persistent storage is unverified, and privacy/legal approval is outstanding. See `docs/WAITLIST_ARCHITECTURE.md` for the current reference implementation.

The early-access waitlist is separate from closed alpha and uses a separate backend.

Proposed request flow:

```text
Visitor
   |
   v
Website waitlist form
   |
   v
Server-side validation
   |
   v
Rate limiting and bot protection
   |
   v
Separate waitlist database
   |
   v
Double opt-in email
   |
   v
Verified subscription
```

Requirements:

- Collect only information required for the stated purpose.
- Validate input on the server.
- Apply rate limits.
- Use appropriate bot protection.
- Store verification tokens securely.
- Make tokens single-use and time-limited.
- Do not treat an unverified email as a confirmed subscriber.
- Provide unsubscribe functionality.
- Restrict database access.
- Apply Row Level Security or equivalent access controls where supported.
- Avoid logging email addresses and tokens unnecessarily.
- Document retention and deletion procedures.

Do not build the form as a decorative interface that appears to submit successfully without a functioning backend.

## 10. Privacy and security architecture

### Initial website

- No analytics by default.
- No advertising trackers.
- No fingerprinting.
- No unnecessary third-party scripts.
- No unnecessary cookies or browser storage.
- No secrets embedded in client-side code.
- HTTPS on the production domain.
- Appropriate security headers.
- A restrictive Content Security Policy, tested against the actual deployed resources.
- Dependency updates and vulnerability checks.

Do not assume that a site requires no privacy notice or consent mechanism simply because it does not use traditional analytics. Assess the actual technologies and applicable law.

### Future forms

Before collecting personal information:

1. Identify the purpose.
2. Identify the lawful basis and required notice.
3. Collect the minimum necessary data.
4. Define retention and deletion.
5. Restrict access.
6. Test security and failure cases.
7. Publish accurate privacy information.

Legal review is required before public data collection at scale.

## 11. Performance architecture

Performance is a product requirement.

Initial targets:

- Critical first-load transfer budget below 150 KB where practical.
- Minimize JavaScript shipped to the browser.
- Use responsive images.
- Prefer modern image formats where supported.
- Avoid oversized fonts and unnecessary font weights.
- Lazy-load below-the-fold imagery.
- Avoid layout shifts.
- Keep interactions responsive on mid-range Android devices.
- Test on mobile viewport sizes and throttled network conditions.

Lighthouse scores above 95 are an aspiration, not a verified result.

Measure the built and deployed website rather than relying only on development mode.

## 12. Accessibility architecture

Target WCAG 2.2 AA.

Requirements:

- Semantic HTML.
- Logical heading order.
- Keyboard-accessible navigation and controls.
- Visible focus indicators.
- Sufficient colour contrast.
- Accessible form labels and error messages.
- Reduced-motion support.
- Screen-reader-friendly interactive states.
- 200% zoom usability.
- Appropriate alternative text for meaningful images.

Accessibility must be tested as features are introduced, not postponed until launch.

## 13. SEO and discoverability

Implement:

- Unique page titles.
- Meaningful meta descriptions.
- Canonical URLs.
- Open Graph metadata.
- Appropriate social-sharing images.
- XML sitemap.
- Robots configuration.
- Descriptive page headings.
- Structured data only where accurate and appropriate.

Use Nūr as the public brand name. Support Nur in URLs and search-related content where appropriate.

Do not use structured data to invent ratings, reviews or product claims.

## 14. Deployment and environments

Proposed environments:

### Local development

Used for implementation and testing.

### Preview

Used to inspect changes before they reach production.

### Production

The public Nūr website.

Hosting provider is not yet confirmed.

Deployment requirements:

- Production builds must pass.
- Environment-specific secrets must remain server-side.
- Preview deployments must not accidentally collect real user data.
- Production configuration must be documented.
- Rollback must be possible.
- Domain and HTTPS configuration must be verified.

## 15. Quality assurance

Before a release, check:

- Production build.
- Broken internal and external links.
- Mobile responsiveness.
- Keyboard navigation.
- Screen-reader behaviour.
- Colour contrast.
- Reduced-motion behaviour.
- Performance on constrained devices.
- Browser console errors.
- Security headers.
- Form validation and backend behaviour, when forms exist.

Automate repeatable checks through CI.

A successful build alone does not prove that the website is ready to launch.

## 16. Implementation sequence

1. Establish documentation and architecture.
2. Create the global design system.
3. Build shared layout and navigation.
4. Build the homepage.
5. Build initial trust and product-information pages.
6. Add accessible interactive demonstrations.
7. Keep the local waitlist reference implementation inactive publicly until privacy/legal, hosting, and real-provider decisions are approved (see `docs/WAITLIST_ARCHITECTURE.md`).
8. Add CI and quality checks.
9. Verify production hosting, domain and release readiness.

## 17. Architecture change control

Before adding a major dependency, service or integration, document:

- The problem it solves.
- Why the existing architecture is insufficient.
- Privacy implications.
- Security implications.
- Performance cost.
- Maintenance burden.
- Alternatives considered.

Keep the website independent, lightweight and maintainable.
